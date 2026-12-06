// Stable contract for the Summit site: which podcast audio post carries the audio of which Summit talk.
// [{youtube_id, podcast_url}]. Built from src/data/summit-posts.json (scripts/summit-join.py).
import { getAllPosts, getPostPath } from '../lib/posts';
import { SITE } from '../lib/agentEpisodes';
import joined from '../data/summit-posts.json';

export async function GET() {
	const posts = await getAllPosts();
	const map = joined as Record<string, string>;
	const rows = posts.filter((p) => map[p.id]).map((p) => ({ youtube_id: map[p.id], podcast_url: `${SITE}${getPostPath(p)}.html` }))
		.sort((a, b) => a.youtube_id.localeCompare(b.youtube_id));
	return new Response(JSON.stringify(rows, null, 1) + '\n', { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
