// WebMCP: gives the archive tools to an AI agent that runs in the browser. A browser without WebMCP does nothing here.
// Chrome has the API at document.modelContext (https://developer.chrome.com/docs/ai/webmcp/imperative-api).
// The newest draft of the spec renames it to window.toolManager; no browser has that name yet (checked 2026-12-27).
// The definitions are a literal copy of mcp/src/tools.ts, so that scanners can read them. mcp.test.ts checks that both are equal.
import { apiUrl } from '../../mcp/src/routes';

type Args = Record<string, unknown>;
type Options = { signal?: AbortSignal };
interface ModelContext {
	registerTool(tool: {
		name: string;
		title: string;
		description: string;
		inputSchema: object;
		annotations: { readOnlyHint: boolean };
		execute(args: Args, options?: Options): Promise<unknown>;
	}): Promise<unknown> | void;
}

async function callApi(tool: string, args: Args, options?: Options): Promise<unknown> {
	const response = await fetch(apiUrl(tool, args ?? {}), { signal: options?.signal });
	const body = await response.json();
	if (!response.ok) throw new Error(`${body.error.message} ${body.error.hint}`);
	return body;
}

const modelContext =
	(document as { modelContext?: ModelContext }).modelContext ?? (navigator as { modelContext?: ModelContext }).modelContext;

if (modelContext) {
	Promise.all([
		modelContext.registerTool({
			name: 'search_episodes',
			title: 'Search episodes',
			description:
				'Search the episodes of the Hebrew tech podcast "רברס עם פלטפורמה" (Reversim, since 2009) by title, guest, company and show notes. Query in Hebrew or English. Returns episode ids, titles, dates, guests and a one-line summary.',
			inputSchema: {
				type: 'object',
				properties: {
					query: { type: 'string', description: 'Words to find, for example "Kafka", "ניהול צוות", a guest name or a company name.' },
					limit: { type: 'integer', minimum: 1, maximum: 25, default: 10, description: 'Maximum number of episodes.' },
				},
				required: ['query'],
			},
			annotations: { readOnlyHint: true },
			execute: (args, options) => callApi('search_episodes', args, options),
		}),
		modelContext.registerTool({
			name: 'search_transcripts',
			title: 'Search transcripts',
			description:
				'Search inside what was said in the episodes (full transcripts, Hebrew with English technical terms). Returns passages of about one minute with the episode, the time, and a link that plays from that time. Not all old episodes have a transcript.',
			inputSchema: {
				type: 'object',
				properties: {
					query: { type: 'string', description: 'Words that were said, for example "Vendor Lock-in" or "מוח ארגוני".' },
					episode: { type: 'string', description: 'Optional: an episode id or number, to search in one episode only.' },
					limit: { type: 'integer', minimum: 1, maximum: 20, default: 8, description: 'Maximum number of passages.' },
				},
				required: ['query'],
			},
			annotations: { readOnlyHint: true },
			execute: (args, options) => callApi('search_transcripts', args, options),
		}),
		modelContext.registerTool({
			name: 'get_episode',
			title: 'Get an episode',
			description: 'Get one episode: title, date, guests, companies, topics, links and the full show notes. Use an episode id from a search, or the episode number.',
			inputSchema: { type: 'object', properties: { episode: { type: 'string', description: 'Episode id or number, for example "522".' } }, required: ['episode'] },
			annotations: { readOnlyHint: true },
			execute: (args, options) => callApi('get_episode', args, options),
		}),
		modelContext.registerTool({
			name: 'get_transcript',
			title: 'Get a transcript',
			description: 'Get the transcript of one episode, or a part of it by time. A full transcript is long (about 10,000 words for an hour); ask for a time range when you can.',
			inputSchema: {
				type: 'object',
				properties: {
					episode: { type: 'string', description: 'Episode id or number.' },
					from_seconds: { type: 'integer', minimum: 0, default: 0, description: 'Start of the range, in seconds from the start of the audio.' },
					to_seconds: { type: 'integer', minimum: 0, description: 'Default: 15 minutes after from_seconds.' },
				},
				required: ['episode'],
			},
			annotations: { readOnlyHint: true },
			execute: (args, options) => callApi('get_transcript', args, options),
		}),
		modelContext.registerTool({
			name: 'list_recent_episodes',
			title: 'List recent episodes',
			description: 'List the newest episodes, newest first. Use it for questions about the latest episode. Returns the same fields as search_episodes.',
			inputSchema: { type: 'object', properties: { limit: { type: 'integer', minimum: 1, maximum: 50, default: 10, description: 'Maximum number of episodes.' } } },
			annotations: { readOnlyHint: true },
			execute: (args, options) => callApi('list_recent_episodes', args, options),
		}),
		modelContext.registerTool({
			name: 'list_topics',
			title: 'List topics',
			description: 'List the 14 topics of the archive (AI, security, infrastructure and more) with the number of episodes of each.',
			inputSchema: { type: 'object', properties: {} },
			annotations: { readOnlyHint: true },
			execute: (args, options) => callApi('list_topics', args, options),
		}),
		modelContext.registerTool({
			name: 'get_topic',
			title: 'Get a topic overview',
			description: 'Get the overview of one topic: what the episodes cover, the different views they show, and the episodes to start with. The text is written by an AI from the episode summaries.',
			inputSchema: { type: 'object', properties: { topic: { type: 'string', description: 'A topic key from list_topics, for example "security".' } }, required: ['topic'] },
			annotations: { readOnlyHint: true },
			execute: (args, options) => callApi('get_topic', args, options),
		}),
		modelContext.registerTool({
			name: 'get_guest',
			title: 'Find a guest',
			description: 'Find a guest by name (Hebrew or English, part of a name works). Returns the episodes where the person was a guest, with company and role.',
			inputSchema: { type: 'object', properties: { name: { type: 'string', description: 'Guest name, at least 2 characters.' } }, required: ['name'] },
			annotations: { readOnlyHint: true },
			execute: (args, options) => callApi('get_guest', args, options),
		}),
		modelContext.registerTool({
			name: 'search_links',
			title: 'Search show-note links',
			description: 'Search the links that the hosts put in the show notes (articles, GitHub repositories, videos, papers). Returns the link, its text and the episode.',
			inputSchema: {
				type: 'object',
				properties: {
					query: { type: 'string', description: 'Part of the link text or address, for example "kubernetes" or "github.com".' },
					kind: { type: 'string', enum: ['article', 'video', 'github-repo', 'github', 'wikipedia', 'paper', 'site'], description: 'Optional: only this kind.' },
					limit: { type: 'integer', minimum: 1, maximum: 30, default: 10, description: 'Maximum number of links.' },
				},
				required: ['query'],
			},
			annotations: { readOnlyHint: true },
			execute: (args, options) => callApi('search_links', args, options),
		}),
		modelContext.registerTool({
			name: 'get_predictions',
			title: 'Get predictions',
			description: 'Predictions that the hosts and guests made in the Carburetor episodes, with what happened. Only predictions whose status was checked and approved by the host are listed; others are not public yet.',
			inputSchema: { type: 'object', properties: { status: { type: 'string', enum: ['came_true', 'partly', 'no', 'too_early'], description: 'Optional filter.' } } },
			annotations: { readOnlyHint: true },
			execute: (args, options) => callApi('get_predictions', args, options),
		}),
	]).catch((e) => console.warn('WebMCP tools not registered:', e));
}
