// Reads the wiki data in wiki/data/episodes/*.json (written by scripts/build-wiki.py)
// and joins each entry with its post. All wiki text is machine-made.
import { getAllPosts, getPostPath, type PostEntry } from './posts';
import { SITE } from './agentEpisodes';
import { catalog } from './catalog';

export const WIKI_NOTICE = 'עמוד זה נוצר אוטומטית על ידי מודל שפה ממקורות הפרק. ייתכנו בו שגיאות. כדאי לבדוק מול הפרק לפני שמצטטים.';

export interface WikiKeyPoint { sec: number; point: string }
export interface WikiRecord {
	id: string;
	model: string;
	has_transcript: boolean;
	summary: string;
	key_points: WikiKeyPoint[];
	takeaways: string[];
	technologies: string[];
	companies: string[];
	tools_repos: string[];
	books: string[];
	tags: string[];
}
export interface WikiEpisode {
	rec: WikiRecord;
	post: PostEntry;
	path: string; // /YYYY/MM/slug (no extension)
	year: number;
	slug: string; // wiki page slug, the lower-case post id
}

const files = import.meta.glob('../../wiki/data/episodes/*.json', { eager: true, import: 'default' }) as Record<string, WikiRecord>;
const records = new Map<string, WikiRecord>(Object.values(files).map((r) => [r.id.toLowerCase().replace(/\.html$/, ''), r]));

export async function wikiEpisodes(): Promise<WikiEpisode[]> {
	const posts = await getAllPosts();
	const out: WikiEpisode[] = [];
	for (const post of posts) {
		const rec = records.get(post.id.toLowerCase().replace(/\.html$/, ''));
		if (!rec) continue;
		out.push({ rec, post, path: getPostPath(post), year: post.data.date.getFullYear(), slug: post.id.toLowerCase().replace(/\.html$/, '') });
	}
	return out;
}

export function mmss(sec: number): string {
	const h = Math.floor(sec / 3600);
	const m = Math.floor((sec % 3600) / 60);
	const s = Math.floor(sec % 60);
	const p = (n: number) => String(n).padStart(2, '0');
	return h ? `${h}:${p(m)}:${p(s)}` : `${m}:${p(s)}`;
}

export function episodeLabel(e: WikiEpisode): string {
	const n = e.post.data.episode;
	const t = e.post.data.title;
	return n && !t.startsWith(`${n}:`) && !t.startsWith(`${n}.`) ? `פרק ${n}: ${t}` : t;
}

export function wikiMarkdown(e: WikiEpisode): string {
	const { rec, post } = e;
	const url = `${SITE}${e.path}.html`;
	const lines: string[] = [
		`# ${episodeLabel(e)}`,
		'',
		`> ${WIKI_NOTICE}`,
		'',
		`- פרק: ${url}`,
		`- תאריך: ${post.data.date.toISOString().slice(0, 10)}`,
	];
	const guests = catalog[post.id]?.guests;
	if (guests?.length) lines.push(`- אורחים: ${guests.map((g) => g.name_he || g.name_en).join(', ')}`);
	lines.push('', '## תקציר', '', rec.summary);
	if (rec.key_points.length) {
		lines.push('', '## נקודות מרכזיות', '');
		for (const k of rec.key_points) lines.push(`- [${mmss(k.sec)}](${url}#t=${k.sec}) ${k.point}`);
	}
	if (rec.takeaways.length) lines.push('', '## מה לקחת מהפרק', '', ...rec.takeaways.map((t) => `- ${t}`));
	const lists: [string, string[]][] = [
		['טכנולוגיות', rec.technologies], ['חברות', rec.companies], ['כלים וריפוזיטוריז', rec.tools_repos], ['ספרים ומאמרים', rec.books],
	];
	for (const [title, items] of lists) if (items.length) lines.push('', `## ${title}`, '', items.join(', '));
	if (!rec.has_transcript) lines.push('', '_אין תמלול לפרק הזה. התקציר מבוסס על הערות הפרק בלבד._');
	return lines.join('\n') + '\n';
}
