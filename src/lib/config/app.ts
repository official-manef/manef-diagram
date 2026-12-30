// Public, build-time branding only. Never put secrets or per-user state here.
export const appConfig = {
	name: 'Manef Diagram',
	shortName: 'Manef Diagram',
	description:
		'Explore, edit, and share interactive architecture maps of services and their dependencies.',
	locale: 'en',
	themeColor: '#171717',
	backgroundColor: '#fafafa',
	tagline: 'Architecture inventory',
	landing: {
		badge: 'Manef Diagram',
		title: 'Interactive architecture and service maps',
		description: 'A reusable, interactive map of MANEF public services.',
		action: 'Explore architecture'
	}
} as const;
