// Markdown copy of each wiki episode page, for AI agents.
import { wikiEpisodes, wikiMarkdown, type WikiEpisode } from '../../../lib/wiki';

export async function getStaticPaths() {
	return (await wikiEpisodes()).map((e) => ({ params: { id: e.slug }, props: { e } }));
}

export function GET({ props }: { props: { e: WikiEpisode } }) {
	return new Response(wikiMarkdown(props.e), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
