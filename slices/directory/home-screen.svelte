<script lang="ts">
	import { resolve } from '$app/paths';
	import PublicFrame from './public-frame.svelte';
	import { products } from './catalog';
	const diagram = products.find((product) => product.id === 'diagram')!;
</script>

<PublicFrame>
	<main class="public-main">
		<section class="hero map-intro">
			<div>
				<p class="eyebrow">Manef Diagram / Architecture workspace</p>
				<h1>Manef Diagram</h1>
				<p class="lead">
					Follow a service to see what it connects to. Explore the public map, edit a component or
					import your own graph.
				</p>
				<div class="row map-actions">
					<a class="btn primary" href={resolve('app')}>Start mapping</a>
					<a class="btn" href={resolve('guide')}>Read the guide</a>
				</div>
			</div>

			<fieldset class="branch-map">
				<legend>Trace a connection</legend>
				<div class="map-plot">
					<p class="map-origin"><small>Product domain</small><b>manef.dev</b></p>
					<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
						<path d="M0 50 C54 50 46 25 100 25" />
						<path d="M0 50 C54 50 46 75 100 75" />
					</svg>
					<label class="map-end">
						<input type="radio" name="public-route" value="context" checked />
						<span><small>Context graph</small><b>diagram.manef.dev</b></span>
					</label>
					<label class="map-end">
						<input type="radio" name="public-route" value="shell" />
						<span><small>Shell</small><b>mso.manef.dev</b></span>
					</label>
				</div>
				<div class="trace-result" aria-live="polite">
					<p class="path-context">Diagram maps dependencies between services.</p>
					<p class="path-shell">MSO opens a desktop with apps and system tools.</p>
				</div>
			</fieldset>
		</section>
		<section class="public-section">
			<p class="eyebrow">Inside Diagram</p>
			<h2>Explore, edit, and share your architecture.</h2>
			<div class="grid4">
				{#each diagram.features as feature (feature)}
					<article class="card"><h3>{feature}</h3></article>
				{/each}
			</div>
		</section>
		<section class="public-section" id="mcp">
			<p class="eyebrow">For AI assistants and developers</p>
			<h2>Connect Diagram through MCP</h2>
			<p class="lead">
				Connect an AI assistant to Manef Diagram through MCP to explore the public map and trace
				connections using read-only tools.
			</p>
			<p style="margin-top: 18px">
				<a class="btn" href={resolve('guide?section=mcp')}>Read the MCP guide</a>
			</p>
		</section>
		<section class="public-section">
			<h2>Start with the public map</h2>
			<p class="lead">
				Open the app, select a service to inspect its connections, then use search or tags to focus
				the view. Export JSON to keep your edits or share a portable view. Backend storage requires
				a configured account; the public map works without signing in.
			</p>
			<p style="margin-top: 18px">
				Looking for MSO and the other MANEF products? <a href="https://manef.dev/#produk"
					>Explore the MANEF ecosystem ↗</a
				>.
			</p>
		</section>
		<section class="public-section" id="about">
			<h2>About Manef Diagram</h2>
			<p class="lead">
				Manef Diagram is an interactive architecture mapping tool made by Manef in Jakarta. Read
				<a href="https://manef.dev/about">about Manef and the team</a>, or contact us at
				<a href="mailto:official@manef.dev">official@manef.dev</a>.
			</p>
		</section>
	</main>
</PublicFrame>
