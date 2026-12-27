import { schemaFeed } from '../../lib/agents';
import { agentEpisodes, SITE } from '../../lib/agentEpisodes';

export async function GET() {
	return new Response(schemaFeed(SITE, await agentEpisodes()), { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8' } });
}
