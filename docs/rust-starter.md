# Diagram and the Svelte Rust starter

This product retains its SvelteKit routes, Vercel adapter, app shell, graph editor,
embeds and optional Convex persistence. The generator metadata in
[starter-origin.json](starter/starter-origin.json) identifies the Rust profile
imported from `rahmanef63/template-svelte-rust-starter`. The [starter notice](starter/LICENSE)
covers those files. The origin describes the imported profile, not the host app.

## Verify the contract

Install the pinned toolchain with rustup and use the repository's Node and Bun versions.
Run `bun run test:starter` to test the Rust router, build it from the lockfile and
exercise the SvelteKit adapter against the real binary on an ephemeral loopback port.
The same check runs inside `bun run verify`. No URL or production credentials are required.

For interactive testing, run `bun run dev:api` in one shell and
`RUST_API_URL=http://127.0.0.1:8788 bun run dev` in another. Request
`/api/backend/health` from the frontend. A healthy service returns only `ok`,
`stack` and `version`. Stopping the service produces 502. Removing the private
origin and restarting the frontend produces 503. Diagram pages remain independent.

## Deployment

Vercel, Node and the Workers pilot build the existing web application. A web deploy
does not start a second service. Leave the private setting blank on those targets
until an HTTPS service has been provisioned separately. To disable the integration,
remove the setting. Reverting the PR also removes the optional probe and local tools.
