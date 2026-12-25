import { RUST_API_URL } from '$app/env/private';
import { rustHealthResponse } from '#lib/server/backend/health.js';

export function GET(): Promise<Response> {
	return rustHealthResponse(RUST_API_URL);
}
