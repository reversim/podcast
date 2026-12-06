import { wikiEpisodes } from '../../../lib/wiki';
import { getSynth, series, synthMarkdown, idKey } from '../../../lib/wikiSynth';
import { SITE } from '../../../lib/agentEpisodes';

export async function getStaticPaths() {
	const all = await wikiEpisodes();
	return Object.entries(series).map(([key, s]) => {
		const ids = new Set(s.ids.map(idKey));
		return { params: { key }, props: { title: s.title, episodes: all.filter((e) => ids.has(idKey(e.rec.id))).reverse() } };
	});
}
export function GET({ params, props }: { params: { key: string }; props: { title: string; episodes: Awaited<ReturnType<typeof wikiEpisodes>> } }) {
	return new Response(synthMarkdown(props.title, `${SITE}/wiki/series/${params.key}.html`, getSynth('series', params.key), props.episodes), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
