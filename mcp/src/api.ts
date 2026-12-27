// REST API over the same tools as the MCP server: GET /api/v1/…, JSON answers, no login. /openapi.json describes it.
// No Cloudflare types here: the Astro site imports this file too, to write its own copy of /openapi.json.
import { TOOLS, ToolError, type Schema } from './tools';

export const API_ORIGIN = 'https://mcp.reversim.com';
export const API_DOCS = 'https://www.reversim.com/api.html';
const PREFIX = '/api/v1';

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
const toolOf = (name: string) => TOOLS.find((t) => t.name === name)!;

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

type Reply = { status: number; body: unknown; headers?: Record<string, string> };
const problem = (status: number, code: string, message: string, hint: string, headers?: Record<string, string>): Reply => ({
	status,
	body: { error: { code, message, hint, docs: API_DOCS } },
	headers,
});

/** Finds the route for a path, with the arguments in the path. Throws URIError when the path has a bad %-escape. */
function matchRoute(path: string) {
	const parts = path.split('/');
	for (const route of ROUTES) {
		const names = route.path.split('/');
		if (names.length !== parts.length) continue;
		const isArg = (n: string) => n.startsWith('{');
		if (!names.every((n, i) => (isArg(n) ? parts[i] !== '' : n === parts[i]))) continue;
		const args: Record<string, unknown> = {};
		names.forEach((n, i) => {
			if (isArg(n)) args[n.slice(1, -1)] = decodeURIComponent(parts[i]);
		});
		return { route, args };
	}
	return null;
}

/** Checks one query parameter against its schema. Returns the value, or throws a ToolError. */
function readParam(name: string, raw: string, schema: Schema): unknown {
	if (schema.type === 'integer') {
		const n = Number(raw);
		const { minimum = -Infinity, maximum = Infinity } = schema;
		if (!/^-?\d+$/.test(raw) || n < minimum || n > maximum) {
			throw new ToolError(`"${name}" must be an integer${maximum === Infinity ? ` of ${minimum} or more` : ` from ${minimum} to ${maximum}`}.`);
		}
		return n;
	}
	if (schema.enum && !schema.enum.includes(raw)) throw new ToolError(`"${name}" must be one of: ${schema.enum.join(', ')}.`);
	return raw;
}

/** Answers /openapi.json and /api/…. Returns null for all other paths. */
export async function handleApi(
	request: { method: string },
	url: URL,
	call: (tool: string, args: Record<string, unknown>) => Promise<unknown>,
): Promise<Reply | null> {
	const isSpec = url.pathname === '/openapi.json';
	if (!isSpec && url.pathname !== '/api' && !url.pathname.startsWith('/api/')) return null;
	if (request.method !== 'GET') {
		return problem(405, 'method_not_allowed', 'The API is read-only.', 'Send a GET request.', { allow: 'GET, OPTIONS' });
	}
	if (isSpec) return { status: 200, body: openApi() };
	const notFound = () => problem(404, 'route_not_found', `No route ${url.pathname.slice(0, 100)}.`, `See the routes in ${API_ORIGIN}/openapi.json.`);
	try {
		const match = url.pathname.startsWith(`${PREFIX}/`) ? matchRoute(url.pathname.slice(PREFIX.length).replace(/\/$/, '')) : null;
		if (!match) return notFound();
		const { inputSchema } = toolOf(match.route.tool);
		const args = match.args;
		for (const [name, schema] of Object.entries(inputSchema.properties)) {
			const raw = url.searchParams.get(name);
			if (name in args || raw === null || raw === '') continue;
			args[name] = readParam(name, raw, schema);
		}
		const missing = (inputSchema.required ?? []).filter((name) => !(name in args));
		if (missing.length) throw new ToolError(`The parameter "${missing[0]}" is required.`);
		return { status: 200, body: await call(match.route.tool, args) };
	} catch (e) {
		if (e instanceof URIError) return notFound();
		if (e instanceof ToolError) {
			return e.status === 404
				? problem(404, 'not_found', e.message, `Search first: ${API_ORIGIN}${PREFIX}/search/episodes?query=kafka`)
				: problem(400, 'invalid_parameter', e.message, `See the parameters in ${API_ORIGIN}/openapi.json.`);
		}
		console.error('api error', url.pathname, e);
		return problem(500, 'internal_error', 'The archive search failed.', 'Try again later.');
	}
}

/** The OpenAPI 3.1 document, made from the tool definitions. */
export function openApi() {
	const error = (description: string) => ({ description, content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } });
	const paths = Object.fromEntries(
		ROUTES.map(({ path, tool }) => {
			const t = toolOf(tool);
			const parameters = Object.entries(t.inputSchema.properties).map(([name, { description, ...schema }]) => {
				const inPath = path.includes(`{${name}}`);
				return { name, in: inPath ? 'path' : 'query', required: inPath || (t.inputSchema.required ?? []).includes(name), description, schema };
			});
			return [
				`${PREFIX}${path}`,
				{
					get: {
						operationId: tool,
						summary: t.title,
						description: t.description,
						parameters,
						responses: {
							200: { description: 'OK', content: { 'application/json': { schema: t.outputSchema } } },
							...(parameters.length ? { 400: error('A parameter is missing or not valid.') } : {}),
							...(path.includes('{') ? { 404: error('Not found.') } : {}),
							500: error('The archive search failed.'),
						},
					},
				},
			];
		}),
	);
	return {
		openapi: '3.1.0',
		info: {
			title: 'Reversim API',
			version: '1.0.0',
			description:
				'Read-only API of the Reversim podcast archive (רברס עם פלטפורמה), a Hebrew podcast for software developers, since 2009. Search episodes, show notes and transcripts. Free, no login, no API key. An address that sends more than 50 requests in 10 seconds is blocked for 10 seconds. The same tools are an MCP server at https://mcp.reversim.com/mcp.',
			contact: { name: 'Reversim', url: 'https://www.reversim.com/about.html' },
		},
		externalDocs: { description: 'Documentation', url: API_DOCS },
		servers: [{ url: API_ORIGIN }],
		security: [],
		paths,
		components: {
			schemas: {
				Error: {
					type: 'object',
					required: ['error'],
					properties: {
						error: {
							type: 'object',
							required: ['code', 'message', 'hint', 'docs'],
							properties: {
								code: { type: 'string', enum: ['invalid_parameter', 'not_found', 'route_not_found', 'method_not_allowed', 'internal_error'] },
								message: { type: 'string', description: 'What is wrong.' },
								hint: { type: 'string', description: 'What to do next.' },
								docs: { type: 'string', description: 'Documentation page.' },
							},
						},
					},
				},
			},
		},
	};
}
