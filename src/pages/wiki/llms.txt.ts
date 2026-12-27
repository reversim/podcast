// /wiki/llms.txt: the wiki part of /llms.txt, with the Markdown pages of topics, series, years, guests and companies.
import { wikiEpisodes } from '../../lib/wiki';
import { series } from '../../lib/wikiSynth';
import { guestPages, companyPages } from '../../lib/wikiPeople';
import { TOPIC_LABELS } from '../../lib/catalog';
import { SITE } from '../../lib/agentEpisodes';

export async function GET() {
	const [all, guests, companies] = await Promise.all([wikiEpisodes(), guestPages(), companyPages()]);
	const years = [...new Set(all.map((e) => e.year))].sort((a, b) => b - a);
	const section = (title: string, links: string[]) => `## ${title}\n\n${links.join('\n')}\n`;
	const text = [
		`# Reversim Podcast: episode wiki\n\n> Machine-made summaries, key points and technologies for ${all.length} episodes, in Hebrew. They can have errors. Check the episode before you quote it.\n`,
		section('Data', [
			`- [All episodes as JSON Lines](${SITE}/episodes.jsonl): summary, tags, technologies, companies, tools and books of each episode`,
			`- [Carburetor predictions](${SITE}/wiki/predictions.md)`,
			`- [Full site index](${SITE}/llms.txt)`,
		]),
		section('Topics', Object.entries(TOPIC_LABELS).map(([k, v]) => `- [${v}](${SITE}/topics/${k}.md)`)),
		section('Series', Object.entries(series).map(([k, v]) => `- [${v.title}](${SITE}/wiki/series/${k}.md)`)),
		section('Years', years.map((y) => `- [${y}](${SITE}/wiki/years/${y}.md)`)),
		section('Guests', guests.map((p) => `- [${p.group.name}](${SITE}/wiki/guests/${p.slug}.md)`)),
		section('Companies', companies.map((p) => `- [${p.group.name}](${SITE}/wiki/companies/${p.slug}.md)`)),
	].join('\n');
	return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
