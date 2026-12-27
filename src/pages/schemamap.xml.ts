import { schemaMap } from '../lib/agents';
import { SITE } from '../lib/agentEpisodes';

export const GET = () => new Response(schemaMap(SITE), { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
