<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import { themePreference } from '#lib/theme.svelte.js';
	import { siteLinks } from '#lib/config/navigation.js';
	import { appConfig } from '#lib/config/app.js';
	import { assets, assetMimeType } from '../../assets.config';
	import { diagramSchema, pageMetadata, pageIndexable, seoSettings } from '#lib/config/metadata.js';
	import { page } from '$app/state';
	import {
		PUBLIC_CONVEX_URL,
		PUBLIC_SITE_URL,
		PUBLIC_SEO_INDEXABLE,
		PUBLIC_GOOGLE_SITE_VERIFICATION,
		PUBLIC_BING_SITE_VERIFICATION,
		PUBLIC_TWITTER_SITE
	} from '$app/env/public';
	import ConvexProvider from '#lib/components/convex-provider.svelte';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
	onMount(() => {
		themePreference.init();
		const media = window.matchMedia('(prefers-color-scheme: dark)');
		const sync = () => themePreference.sync();
		media.addEventListener('change', sync);
		return () => media.removeEventListener('change', sync);
	});
	$effect(() => {
		document.documentElement.dataset.theme = themePreference.theme;
		document.documentElement.classList.toggle('dark', themePreference.theme === 'dark');
	});
	const convexUrl = $derived(
		page.url.pathname.startsWith('/embed/workspace') ? undefined : PUBLIC_CONVEX_URL
	);
	const seo = seoSettings({
		PUBLIC_SITE_URL,
		PUBLIC_SEO_INDEXABLE,
		PUBLIC_GOOGLE_SITE_VERIFICATION,
		PUBLIC_BING_SITE_VERIFICATION,
		PUBLIC_TWITTER_SITE
	});
	const schema = $derived(
		page.error ? undefined : diagramSchema(seo, page.url.pathname, page.data.meta, page.status)
	);
	const metadata = $derived(
		pageMetadata(
			page.error ? { title: `${page.status}` } : page.data.meta,
			page.url.pathname.replace(/^\/embed\/workspace(?=\/|$)/, '/workspace'),
			page.url.pathname.startsWith('/embed/workspace') ? siteLinks.ecosystemOrigin : seo.origin
		)
	);
</script>

<svelte:head>
	<title>{metadata.title}</title>
	{#if schema}
		<svelte:element this={"script"} type="application/ld+json">{schema}</svelte:element>
	{/if}
	<meta name="description" content={metadata.description} />
	<link rel="icon" type={assetMimeType(assets.favicon.path)} href={assets.favicon.path} />
	<link rel="apple-touch-icon" href={assets.appleIcon.path} />
	<link rel="manifest" href="/site.webmanifest" />
	<meta name="theme-color" content={appConfig.themeColor} />
	<meta
		name="robots"
		content={pageIndexable(seo, page.data.meta, page.status) ? 'index,follow' : 'noindex,nofollow'}
	/>
	{#if metadata.canonical}<link rel="canonical" href={metadata.canonical} /><meta
			property="og:url"
			content={metadata.canonical}
		/>{/if}
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={appConfig.name} />
	<meta property="og:title" content={metadata.title} />
	<meta property="og:description" content={metadata.description} />
	<meta property="og:image" content={metadata.image} />
	<meta property="og:image:width" content={String(assets.socialImage.width)} />
	<meta property="og:image:height" content={String(assets.socialImage.height)} />
	<meta property="og:image:alt" content={`${appConfig.name} preview`} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={metadata.title} />
	<meta name="twitter:description" content={metadata.description} />
	<meta name="twitter:image" content={metadata.image} />
	{#if seo.twitterSite}<meta name="twitter:site" content={seo.twitterSite} />{/if}
	{#if seo.googleVerification}<meta
			name="google-site-verification"
			content={seo.googleVerification}
		/>{/if}
	{#if seo.bingVerification}<meta name="msvalidate.01" content={seo.bingVerification} />{/if}
</svelte:head>
{#if convexUrl}
	<ConvexProvider url={convexUrl} session={data.auth.session}>
		{@render children()}
	</ConvexProvider>
{:else}
	{@render children()}
{/if}
