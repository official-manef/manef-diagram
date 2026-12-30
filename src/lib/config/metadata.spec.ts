import { expect, test } from 'vitest';
import {
	diagramSchema,
	diagramSchemaPath,
	pageMetadata,
	siteOrigin,
	seoSettings,
	pageIndexable,
	robotsDocument,
	sitemapDocument
} from './metadata';
import { siteLinks } from './navigation';
import { appConfig } from './app';

test('metadata uses explicit origins, route labels and one brand configuration', () => {
	expect(siteOrigin()).toBeUndefined();
	expect(siteOrigin('https://example.com/')).toBe('https://example.com');
	for (const unsafe of [
		'javascript:alert(1)',
		'https://user:secret@example.com',
		'https://example.com/path',
		'https://example.com/?x=1',
		'http://example.com'
	]) {
		expect(() => siteOrigin(unsafe)).toThrow();
	}
	expect(pageMetadata(undefined, '/').canonical).toBeUndefined();
	const meta = pageMetadata(
		{ title: 'Account', description: 'Your profile' },
		'/account',
		siteOrigin('https://example.com')
	);
	expect(meta).toMatchObject({
		title: `Account · ${appConfig.name}`,
		description: 'Your profile',
		canonical: 'https://example.com/account',
		image: 'https://example.com/brand/social-preview.png'
	});
});

test('SEO is opt-in and optional verification settings validate before rendering', () => {
	const preview = seoSettings({ PUBLIC_SITE_URL: 'https://preview.example' });
	expect(pageIndexable(preview, undefined)).toBe(false);
	expect(sitemapDocument(preview)).not.toContain('<url>');
	expect(robotsDocument(preview)).toContain('Allow: /');
	expect(robotsDocument(preview)).not.toContain('Sitemap:');
	const live = seoSettings({
		PUBLIC_SITE_URL: 'https://site.example',
		PUBLIC_SEO_INDEXABLE: 'true',
		PUBLIC_GOOGLE_SITE_VERIFICATION: 'abc_123',
		PUBLIC_BING_SITE_VERIFICATION: '123ABC',
		PUBLIC_TWITTER_SITE: '@example'
	});
	expect(live).toMatchObject({
		googleVerification: 'abc_123',
		bingVerification: '123ABC',
		twitterSite: '@example'
	});
	expect(pageIndexable(live, undefined)).toBe(true);
	expect(pageIndexable(live, { indexable: false })).toBe(false);
	expect(pageIndexable(live, undefined, 404)).toBe(false);
	expect(sitemapDocument(live)).toContain('<loc>https://site.example/</loc>');
	expect(sitemapDocument(live)).toContain('<loc>https://site.example/products</loc>');
	expect(sitemapDocument(live)).not.toContain('/apps/');
	expect(sitemapDocument(live)).not.toContain('/workspace');
	expect(robotsDocument(live)).toContain('Sitemap: https://site.example/sitemap.xml');
	for (const env of [
		{ PUBLIC_SEO_INDEXABLE: 'true' },
		{ PUBLIC_SEO_INDEXABLE: 'yes' },
		{ PUBLIC_GOOGLE_SITE_VERIFICATION: '<meta name="google-site-verification" content="x">' },
		{ PUBLIC_BING_SITE_VERIFICATION: 'invalid token' },
		{ PUBLIC_TWITTER_SITE: 'https://x.com/example' }
	])
		expect(() => seoSettings(env)).toThrow();
});

const diagramSeo = seoSettings({ PUBLIC_SITE_URL: siteLinks.origin, PUBLIC_SEO_INDEXABLE: 'true' });

test.each([
	['/', 'Manef Diagram'],
	['/products', 'Products and proposed surfaces'],
	['/guide', 'Manef Diagram guide'],
	['/audit', 'Implementation audit (3 Oct 2026 snapshot)']
])('only fixed public labels appear in the graph for %s', (path, name) => {
	const hostile = '</script><script>alert(1)</script>&private';
	const meta = { title: hostile, description: hostile };
	expect(diagramSchemaPath(diagramSeo, path, meta, 200)).toBe(path);
	const json = diagramSchema(diagramSeo, path, meta, 200);
	expect(json).toBe(diagramSchema(diagramSeo, path, undefined, 200));
	expect(json).not.toMatch(/<|&|private/);
	const site = `${siteLinks.origin}/`;
	const url = siteLinks.origin + path;
	expect(JSON.parse(json!)).toEqual({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'WebSite',
				'@id': site + '#website',
				url: site,
				name: appConfig.name,
				alternateName: 'MANEF Architecture',
				inLanguage: 'en'
			},
			{
				'@type': 'WebPage',
				'@id': url + '#webpage',
				url,
				name,
				inLanguage: 'en',
				isPartOf: { '@id': site + '#website' }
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
				'@id': site + '#software',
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
	});
});

test.each([
	'',
	'/app',
	'/apps',
	'/apps/dashboard',
	'/diagram',
	'/embed/diagram',
	'/embed/workspace',
	'/embed/workspace/context',
	'/workspace',
	'/account',
	'/products/diagram',
	'/products/',
	'/guide/',
	'/GUIDE',
	'/%67uide',
	'/audit?graph=private',
	'/auth/login',
	'/api/status',
	'/unknown',
	'//guide',
	'toString',
	'__proto__'
])('schema excludes %s independently of the robots default', (path) => {
	expect(diagramSchema(diagramSeo, path, undefined, 200)).toBeUndefined();
});

test('every schema path needs an opted-in Diagram origin, an indexable page and exactly 200', () => {
	const disabled = seoSettings({ PUBLIC_SITE_URL: siteLinks.origin });
	const alternate = seoSettings({
		PUBLIC_SITE_URL: 'https://architecture.manef.dev',
		PUBLIC_SEO_INDEXABLE: 'true'
	});
	for (const path of ['/', '/products', '/guide', '/audit']) {
		for (const seo of [disabled, alternate, seoSettings({})])
			expect(diagramSchema(seo, path, undefined, 200)).toBeUndefined();
		expect(diagramSchema(diagramSeo, path, { indexable: false }, 200)).toBeUndefined();
		for (const status of [0, 100, 201, 204, 206, 301, 302, 308, 400, 401, 403, 404, 500])
			expect(diagramSchema(diagramSeo, path, undefined, status)).toBeUndefined();
	}
});
