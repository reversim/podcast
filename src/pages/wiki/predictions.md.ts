import { predictionsMarkdown } from '../../lib/predictions';

export async function GET() {
	return new Response(await predictionsMarkdown(), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
