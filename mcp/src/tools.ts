// The tools of the MCP server. The REST API (api.ts), /openapi.json and the in-page WebMCP tools of the site use the same definitions.
// No Cloudflare types here: the Astro site imports this file too.
export type Schema = { type: string | string[]; description?: string; properties?: Record<string, Schema>; items?: Schema; required?: string[]; enum?: string[]; minimum?: number; maximum?: number; default?: unknown };
export type ObjectSchema = Schema & { properties: Record<string, Schema> };
export interface Tool {
	name: string;
	title: string;
	description: string;
	inputSchema: ObjectSchema;
	outputSchema: ObjectSchema;
	annotations: { readOnlyHint: boolean; destructiveHint: boolean; idempotentHint: boolean; openWorldHint: boolean };
}

/** A problem that the caller can correct. `status` is the HTTP status in the REST API. */
export class ToolError extends Error {
	constructor(message: string, readonly status: 400 | 404 = 400) {
		super(message);
	}
}

// Clients can reject a result that does not match outputSchema. So a field that can be absent is optional, and a field that can be NULL in D1 is nullable.
const str = (description: string): Schema => ({ type: 'string', description });
const orNull = (type: string, description: string): Schema => ({ type: [type, 'null'], description });
const list = (items: Schema): Schema => ({ type: 'array', items });
const object = (properties: Record<string, Schema>, optional: string[] = []): ObjectSchema => ({
	type: 'object',
	properties,
	required: Object.keys(properties).filter((k) => !optional.includes(k)),
});

const count: Schema = { type: 'integer', description: 'Number of results.' };
const NUMBER = orNull('integer', 'Episode number. Null for specials.');
const DATE = str('Publication date, YYYY-MM-DD.');
const EPISODE = object(
	{
		id: str('Episode id. Use it in get_episode and get_transcript.'), number: NUMBER, title: str('Episode title.'), date: DATE, url: str('Episode page.'),
		guests: str('Guest names.'), companies: str('Company names.'), summary: str('One-line summary.'),
		has_transcript: { type: 'boolean', description: 'True when get_transcript works for this episode.' },
	},
	['guests', 'companies', 'summary'],
);
const TOPIC = object({ key: str('Topic key. Use it in get_topic.'), label: str('Topic name in Hebrew.'), episodes: { type: 'integer', description: 'Number of episodes.' }, url: str('Topic page.') });
const SOURCES = list(str('Source URL.'));
const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

export const TOOLS: Tool[] = [
	{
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
		outputSchema: object({ count, episodes: list(EPISODE) }),
		annotations: READ_ONLY,
	},
	{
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
		outputSchema: object({
			count,
			passages: list(object({
				episode_id: str('Episode id.'), number: NUMBER, title: str('Episode title.'), date: DATE,
				time: str('Start of the passage, mm:ss or h:mm:ss.'), link: str('Episode page that plays from this time.'), text: str('What was said, one "speaker: words" line for each speaker turn.'),
			})),
		}),
		annotations: READ_ONLY,
	},
	{
		name: 'get_episode',
		title: 'Get an episode',
		description: 'Get one episode: title, date, guests, companies, topics, links and the full show notes. Use an episode id from a search, or the episode number.',
		inputSchema: { type: 'object', properties: { episode: { type: 'string', description: 'Episode id or number, for example "522".' } }, required: ['episode'] },
		outputSchema: object({
			...EPISODE.properties,
			kind: orNull('string', 'Type of episode.'), topics: str('Topic keys.'), audio_url: orNull('string', 'Audio file (mp3).'),
			duration_seconds: orNull('integer', 'Length of the audio.'), show_notes: str('Full show notes as plain text.'),
		}, ['guests', 'companies', 'summary', 'topics']),
		annotations: READ_ONLY,
	},
	{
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
		outputSchema: object({
			episode_id: str('Episode id.'), title: str('Episode title.'), url: str('Episode page.'), from: str('Start of the range.'), to: str('End of the range.'),
			duration_seconds: orNull('integer', 'Length of the audio.'), note: str('Quality note.'), transcript: str('Passages of about one minute, each after its [time].'),
		}),
		annotations: READ_ONLY,
	},
	{
		name: 'list_recent_episodes',
		title: 'List recent episodes',
		description: 'List the newest episodes, newest first. Use it for questions about the latest episode. Returns the same fields as search_episodes.',
		inputSchema: { type: 'object', properties: { limit: { type: 'integer', minimum: 1, maximum: 50, default: 10, description: 'Maximum number of episodes.' } } },
		outputSchema: object({ episodes: list(EPISODE) }),
		annotations: READ_ONLY,
	},
	{
		name: 'list_topics',
		title: 'List topics',
		description: 'List the 14 topics of the archive (AI, security, infrastructure and more) with the number of episodes of each.',
		inputSchema: { type: 'object', properties: {} },
		outputSchema: object({ topics: list(TOPIC) }),
		annotations: READ_ONLY,
	},
	{
		name: 'get_topic',
		title: 'Get a topic overview',
		description: 'Get the overview of one topic: what the episodes cover, the different views they show, and the episodes to start with. The text is written by an AI from the episode summaries.',
		inputSchema: { type: 'object', properties: { topic: { type: 'string', description: 'A topic key from list_topics, for example "security".' } }, required: ['topic'] },
		outputSchema: object({
			...TOPIC.properties,
			note: str('How the text was made.'), overview: str('What the episodes cover.'), views: list(str('One view that the episodes show.')),
			start_here: list(object({ id: str('Episode id.'), why: str('Why to start with this episode.') })),
		}),
		annotations: READ_ONLY,
	},
	{
		name: 'get_guest',
		title: 'Find a guest',
		description: 'Find a guest by name (Hebrew or English, part of a name works). Returns the episodes where the person was a guest, with company and role.',
		inputSchema: { type: 'object', properties: { name: { type: 'string', description: 'Guest name, at least 2 characters.' } }, required: ['name'] },
		outputSchema: object({
			count,
			guests: list(object({
				name: str('Name.'), name_en: str('Name in English.'), company: str('Company.'), role: str('Role.'), episodes: list(EPISODE),
			}, ['name_en', 'company', 'role'])),
		}),
		annotations: READ_ONLY,
	},
	{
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
		outputSchema: object({
			count,
			links: list(object({
				url: str('The link.'), text: orNull('string', 'Link text.'), kind: orNull('string', 'Kind of link.'),
				episode: str('Episode title.'), number: NUMBER, episode_url: str('Episode page.'),
			})),
		}),
		annotations: READ_ONLY,
	},
	{
		name: 'get_predictions',
		title: 'Get predictions',
		description: 'Predictions that the hosts and guests made in the Carburetor episodes, with what happened. Only predictions whose status was checked and approved by the host are listed; others are not public yet.',
		inputSchema: { type: 'object', properties: { status: { type: 'string', enum: ['came_true', 'partly', 'no', 'too_early'], description: 'Optional filter.' } } },
		outputSchema: object({
			count, note: str('How the statuses were checked.'),
			predictions: list(object({
				episode: str('Episode title.'), link: str('Episode page that plays from this time.'), by: orNull('string', 'Who made the prediction.'), prediction: str('The prediction.'),
				about_year: orNull('string', 'The year that the prediction is about.'), status: str('came_true, partly, no or too_early.'), evidence: orNull('string', 'What happened.'), sources: SOURCES,
			})),
		}),
		annotations: READ_ONLY,
	},
];
