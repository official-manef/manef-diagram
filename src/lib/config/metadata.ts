import { publicNavigation, siteLinks } from './navigation';
import { appConfig } from './app';
import { assets } from '../../../assets.config';

export function siteOrigin(value = '') {
	if (!value) return undefined;
	const url = new URL(value);
	if (
		!['https:', 'http:'].includes(url.protocol) ||
		url.username ||
		url.password ||
		url.pathname !== '/' ||
		url.search ||
		url.hash
	) {
		throw new Error(
			'PUBLIC_SITE_URL must be an HTTP(S) origin without credentials, path, query or fragment.'
		);
	}
	if (url.protocol === 'http:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
		throw new Error('PUBLIC_SITE_URL must use HTTPS outside local development.');
	}
	return url.origin;
}

export function pageMetadata(meta: App.PageData['meta'], pathname: string, origin?: string) {
	return {
		title: meta?.title ? `${meta.title} · ${appConfig.name}` : appConfig.name,
		description: meta?.description ?? appConfig.description,
		// Never infer the canonical host from an incoming Host header.
		canonical: origin ? `${origin}${pathname}` : undefined,
		image: origin ? `${origin}${assets.socialImage.path}` : assets.socialImage.path
	};
}

// Public values only. Never pass a private integration config to this browser module.
export function seoSettings(env: Readonly<Record<string, string | undefined>>) {
	const origin = siteOrigin(env.PUBLIC_SITE_URL);
	const setting = env.PUBLIC_SEO_INDEXABLE || 'false';
	if (!['true', 'false'].includes(setting))
		throw new Error('PUBLIC_SEO_INDEXABLE must be true or false.');
	if (setting === 'true' && !origin)
		throw new Error('PUBLIC_SITE_URL is required before enabling indexing.');
	const token = (key: string) => {
		const value = env[key]?.trim() || undefined;
		if (value && !/^[A-Za-z0-9_-]{1,256}$/.test(value))
			throw new Error(`${key} must contain only the verification token, not an HTML tag.`);
		return value;
	};
	const twitterSite = env.PUBLIC_TWITTER_SITE?.trim() || undefined;
	if (twitterSite && !/^@[A-Za-z0-9_]{1,15}$/.test(twitterSite))
		throw new Error('PUBLIC_TWITTER_SITE must be an @username.');
	return {
		origin,
		indexable: setting === 'true',
		googleVerification: token('PUBLIC_GOOGLE_SITE_VERIFICATION'),
		bingVerification: token('PUBLIC_BING_SITE_VERIFICATION'),
		twitterSite
	};
}

export function pageIndexable(
	seo: ReturnType<typeof seoSettings>,
	meta: App.PageData['meta'],
	status = 200
) {
	return seo.indexable && status >= 200 && status < 300 && meta?.indexable !== false;
}

const diagramPageNames = {
	'/': 'Manef Diagram',
	'/products': 'Products and proposed surfaces',
	'/guide': 'Manef Diagram guide',
	'/audit': 'Implementation audit (3 Oct 2026 snapshot)'
} as const;

export function diagramSchemaPath(
	seo: ReturnType<typeof seoSettings>,
	pathname: string,
	meta: App.PageData['meta'],
	status: number
) {
	if (
		status !== 200 ||
		seo.origin !== siteLinks.origin ||
		!pageIndexable(seo, meta, status) ||
		!Object.hasOwn(diagramPageNames, pathname)
	)
		return;
	return pathname as keyof typeof diagramPageNames;
}

export function diagramSchema(
	seo: ReturnType<typeof seoSettings>,
	pathname: string,
	meta: App.PageData['meta'],
	status: number
) {
	const path = diagramSchemaPath(seo, pathname, meta, status);
	if (!path) return;
	const site = `${seo.origin}/`;
	const url = `${seo.origin}${path}`;
	// Only publish fixed public labels. Route data is used solely for the indexing decision.
	const graph = {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'WebSite',
				'@id': `${site}#website`,
				url: site,
				name: appConfig.name,
				alternateName: 'MANEF Architecture',
				inLanguage: appConfig.locale
			},
			{
				'@type': 'WebPage',
				'@id': `${url}#webpage`,
				url,
				name: diagramPageNames[path],
				inLanguage: appConfig.locale,
				isPartOf: { '@id': `${site}#website` }
			},
			{
				'@type': 'Organization',
				'@id': 'https://manef.dev/#organization',
				name: 'Manef',
				url: 'https://manef.dev',
				email: 'official@manef.dev'
			},
			{
				'@type': 'SoftwareApplication',
				'@id': `${site}#software`,
				name: appConfig.name,
				alternateName: 'MANEF Architecture',
				url: site,
				description: appConfig.description,
				applicationCategory: 'DeveloperApplication',
				operatingSystem: 'Web',
				inLanguage: appConfig.locale,
				featureList: [
					'Flow and graph editing',
					'Component diagrams',
					'Project, platform, and kind facets',
					'Read-only MCP graph tools',
					'Portable views'
				],
				publisher: { '@id': 'https://manef.dev/#organization' }
			}
		]
	};
	// Script data does not decode HTML entities during SSR.
	return JSON.stringify(graph).replaceAll('<', '\\u003c').replaceAll('&', '\\u0026');
}

export function robotsDocument(seo: ReturnType<typeof seoSettings>) {
	// Crawlers must be able to read noindex. robots.txt is not an access-control mechanism.
	return `User-agent: *\nAllow: /\n${seo.indexable ? `Sitemap: ${seo.origin}/sitemap.xml\n` : ''}`;
}

export function sitemapDocument(seo: ReturnType<typeof seoSettings>) {
	// Public discovery only. The demo workspace and /apps shell stay out of the sitemap.
	const paths = [
		'/',
		...publicNavigation.filter((item) => item.href.startsWith('/')).map((item) => item.href)
	];
	const location = seo.indexable
		? paths.map((path) => `<url><loc>${seo.origin}${path}</loc></url>`).join('')
		: '';
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${location}</urlset>\n`;
}
