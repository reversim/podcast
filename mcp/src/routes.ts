// The routes of the REST API. The browser script of the site (src/scripts/webmcp.ts) imports this file, so keep it small.
export const API_ORIGIN = 'https://mcp.reversim.com';
export const PREFIX = '/api/v1';

/** One route for each tool. A {name} in the path is a tool argument; the other arguments are query parameters. */
export const ROUTES: { path: string; tool: string }[] = [
	{ path: '/episodes', tool: 'list_recent_episodes' },
	{ path: '/episodes/{episode}', tool: 'get_episode' },
	{ path: '/episodes/{episode}/transcript', tool: 'get_transcript' },
	{ path: '/search/episodes', tool: 'search_episodes' },
	{ path: '/search/transcripts', tool: 'search_transcripts' },
	{ path: '/search/links', tool: 'search_links' },
	{ path: '/topics', tool: 'list_topics' },
	{ path: '/topics/{topic}', tool: 'get_topic' },
	{ path: '/guests', tool: 'get_guest' },
	{ path: '/predictions', tool: 'get_predictions' },
];
/** The URL that answers one tool call, for example apiUrl('get_episode', { episode: '522' }). */
export function apiUrl(tool: string, args: Record<string, unknown>): string {
	const rest = { ...args };
	const path = ROUTES.find((r) => r.tool === tool)!.path.replace(/\{(\w+)\}/g, (_, name) => {
		const value = String(rest[name] ?? '');
		delete rest[name];
		return encodeURIComponent(value);
	});
	const query = new URLSearchParams(Object.entries(rest).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => [k, String(v)]));
	return `${API_ORIGIN}${PREFIX}${path}${query.size ? `?${query}` : ''}`;
}
