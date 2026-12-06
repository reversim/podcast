// One JSON record per episode: the public data contract of the wiki (like talks.jsonl on the summit site).
// Fields are stable. Add new fields only; do not rename or remove.
import { wikiEpisodes } from '../lib/wiki';
import { SITE } from '../lib/agentEpisodes';
import { catalog } from '../lib/catalog';

export async function GET() {
	const lines = (await wikiEpisodes()).map(({ rec, post, path, year, slug }) => JSON.stringify({
		id: post.id,
		episode: post.data.episode ?? null,
		date: post.data.date.toISOString().slice(0, 10),
		year,
		title: post.data.title,
		url: `${SITE}${path}.html`,
		markdown: `${SITE}${path}.md`,
		wiki: `${SITE}/wiki/episodes/${slug}.html`,
		wiki_markdown: `${SITE}/wiki/episodes/${slug}.md`,
		audio_url: post.data.audio_url ?? null,
		has_transcript: rec.has_transcript,
		guests: (catalog[post.id]?.guests ?? []).map((g) => g.name_en || g.name_he),
		summary: rec.summary,
		tags: rec.tags,
		technologies: rec.technologies,
		companies: rec.companies,
		tools_repos: rec.tools_repos,
		books: rec.books,
	}));
	return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8' } });
}
