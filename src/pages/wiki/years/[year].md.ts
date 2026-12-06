import { wikiEpisodes } from '../../../lib/wiki';
import { getSynth, synthMarkdown } from '../../../lib/wikiSynth';
import { SITE } from '../../../lib/agentEpisodes';

export async function getStaticPaths() {
	const all = await wikiEpisodes();
	return [...new Set(all.map((e) => e.year))].map((y) => ({ params: { year: String(y) }, props: { episodes: all.filter((e) => e.year === y) } }));
}
export function GET({ params, props }: { params: { year: string }; props: { episodes: Awaited<ReturnType<typeof wikiEpisodes>> } }) {
	return new Response(synthMarkdown(`${params.year}`, `${SITE}/wiki/years/${params.year}.html`, getSynth('year', params.year), props.episodes), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
