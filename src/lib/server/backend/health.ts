// Adapted from the Rust profile of template-svelte-rust-starter, see docs/rust-starter.md.
// The product server never trusts a request-supplied host or forwards user headers.
const MAX_HEALTH_BYTES = 4096;

function backendOrigin(value: string | undefined) {
	if (!value || value !== value.trim()) return;
	try {
		const url = new URL(value);
		const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
		const secure = url.protocol === 'https:' || (url.protocol === 'http:' && loopback);
		if (
			secure &&
			!url.username &&
			!url.password &&
			url.pathname === '/' &&
			!url.search &&
			!url.hash
		) {
			return url.origin;
		}
	} catch {
		// Keep private configuration out of errors and logs.
	}
}

function json(status: number, data: object): Response {
	return Response.json(data, {
		status,
		headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
	});
}

async function readHealth(response: Response) {
	if (!response.body) return;
	if (!response.ok || Number(response.headers.get('content-length')) > MAX_HEALTH_BYTES) {
		await response.body.cancel();
		return;
	}
	const reader = response.body.getReader();
	const buffer = new Uint8Array(MAX_HEALTH_BYTES);
	let length = 0;
	try {
		for (;;) {
			const part = await reader.read();
			if (part.done) break;
			if (length + part.value.length > buffer.length) {
				await reader.cancel();
				return;
			}
			buffer.set(part.value, length);
			length += part.value.length;
		}
	} finally {
		reader.releaseLock();
	}
	const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, length));
	const data = JSON.parse(text);
	if (
		data?.ok !== true ||
		data.stack !== 'Rust + Axum' ||
		typeof data.version !== 'string' ||
		data.version.length < 1 ||
		data.version.length > 64
	)
		return;

	// Allowlist the starter response. Never relay additional upstream fields.
	return { ok: true, stack: 'Rust + Axum', version: data.version };
}

export async function rustHealthResponse(
	value: string | undefined,
	request: typeof fetch = fetch
): Promise<Response> {
	const origin = backendOrigin(value);
	if (!origin) return json(503, { error: 'Rust health service is not configured.' });
	try {
		const response = await request(origin + '/health', {
			headers: { accept: 'application/json' },
			redirect: 'error',
			credentials: 'omit',
			signal: AbortSignal.timeout(5000)
		});
		const data = await readHealth(response);
		if (data) return json(200, data);
	} catch {
		// Transport and decoding errors share the same safe response.
	}
	return json(502, { error: 'Rust health service is unavailable.' });
}
