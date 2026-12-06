// Markdown copy of each topic page, for AI agents.
import { wikiEpisodes } from '../../lib/wiki';
import { getSynth, synthMarkdown } from '../../lib/wikiSynth';
import { catalog, TOPIC_LABELS } from '../../lib/catalog';
import { SITE } from '../../lib/agentEpisodes';

export function getStaticPaths() {
	return Object.keys(TOPIC_LABELS).map((topic) => ({ params: { topic } }));
}
export async function GET({ params }: { params: { topic: string } }) {
	const eps = (await wikiEpisodes()).filter((e) => catalog[e.post.id]?.topics.includes(params.topic));
	return new Response(synthMarkdown(TOPIC_LABELS[params.topic], `${SITE}/topics/${params.topic}.html`, getSynth('topic', params.topic), eps), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
