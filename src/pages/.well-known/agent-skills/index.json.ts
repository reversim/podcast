// Agent Skills index (https://github.com/cloudflare/agent-skills-discovery-rfc, v0.2.0). The digest is the hash of the file that the site serves.
import { readFileSync } from 'node:fs';
import { skillsIndex } from '../../../lib/agents';

export function GET() {
	const files = { '/skills/podcast/SKILL.md': readFileSync('public/skills/podcast/SKILL.md', 'utf8') };
	return new Response(JSON.stringify(skillsIndex(files), null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
