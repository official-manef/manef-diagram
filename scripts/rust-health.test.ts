import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn, execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { rustHealthResponse } from '../src/lib/server/backend/health.ts';

const expected = { ok: true, stack: 'Rust + Axum', version: '1.0.0' };
const ok = async (response: Response) => {
	assert.equal(response.status, 200);
	assert.equal(response.headers.get('cache-control'), 'no-store');
	assert.equal(response.headers.get('x-robots-tag'), 'noindex');
	assert.deepEqual(await response.json(), expected);
};
let calls = 0;
const stub = async (url: string | URL | Request, options?: RequestInit) => {
	calls++;
	assert.equal(url, 'https://health.example.invalid/health');
	assert.equal(options?.redirect, 'error');
	assert.equal(options?.credentials, 'omit');
	assert.ok(options?.signal);
	assert.deepEqual(options?.headers, { accept: 'application/json' });
	return Response.json({ ...expected, extra: 'must never be relayed' });
};
for (const value of [
	undefined,
	'',
	'not a URL',
	'http://health.example.invalid',
	'https://user@health.example.invalid',
	'https://health.example.invalid/custom',
	'https://health.example.invalid/?query',
	'https://health.example.invalid/#frag'
]) {
	const response = await rustHealthResponse(value, stub);
	assert.equal(response.status, 503);
	assert.equal(response.headers.get('cache-control'), 'no-store');
	assert.equal(response.headers.get('x-robots-tag'), 'noindex');
	assert.deepEqual(await response.json(), { error: 'Rust health service is not configured.' });
}
assert.equal(calls, 0);
const origin = 'https://health.example.invalid';
await ok(await rustHealthResponse(origin, stub));
assert.equal(calls, 1);
const invalid = [
	new Response('unavailable', { status: 500 }),
	new Response('not json'),
	new Response(Uint8Array.of(0xff)),
	Response.json({ ...expected, version: '' }),
	Response.json({ ...expected, version: 'x'.repeat(65) }),
	Response.json({ ...expected, stack: 'other' }),
	Response.json({ ...expected, ok: false }),
	Response.json(expected, { headers: { 'content-length': '4097' } }),
	Response.json({ ...expected, padding: 'x'.repeat(4097) })
];
for (const source of invalid) {
	const response = await rustHealthResponse(origin, async () => source);
	assert.equal(response.status, 502);
	assert.deepEqual(await response.json(), { error: 'Rust health service is unavailable.' });
}
const failed = await rustHealthResponse(origin, async () => {
	throw new Error('private failure');
});
assert.equal(failed.status, 502);
assert.doesNotMatch(await failed.text(), /private|invalid/);
console.log(
	'Rust adapter rejected invalid origins and upstream responses and filtered success fields.'
);

// Run the actual Axum binary built by test:starter on a kernel-assigned loopback port.
const { target_directory } = JSON.parse(
	execFileSync(
		'cargo',
		[
			'metadata',
			'--no-deps',
			'--locked',
			'--format-version',
			'1',
			'--manifest-path',
			'backend/Cargo.toml'
		],
		{ encoding: 'utf8' }
	)
);
const bin = join(
	target_directory,
	'debug',
	process.platform === 'win32' ? 'starter-api.exe' : 'starter-api'
);
const child = spawn(bin, [], {
	env: { RUST_BIND: '127.0.0.1:0' },
	stdio: ['ignore', 'pipe', 'inherit']
});
const closed = once(child, 'close');
try {
	const [chunk] = await once(child.stdout, 'data', { signal: AbortSignal.timeout(15000) });
	const address = String(chunk).match(/Rust API listening on (127\.0\.0\.1:\d+)/);
	assert.ok(address, 'Rust service must start on loopback');
	await ok(await rustHealthResponse('http://' + address[1]));
	console.log('SvelteKit health adapter and the locked Axum service agree.');
} finally {
	child.kill('SIGTERM');
	await closed;
}
