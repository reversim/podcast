// Links from a YouTube video id to its transcript and wiki page on summit.reversim.com.
// Source: https://summit.reversim.com/wiki/talks.jsonl (a stable contract of the summit repo).
// The build reads the live file. If the fetch fails, it uses the copy in src/data/summit-wiki-links.json.
import fallback from '../data/summit-wiki-links.json';

export const SUMMIT = 'https://summit.reversim.com';
export interface SummitLink { wiki: string; transcript: string }

export function parseTalksJsonl(text: string): Record<string, SummitLink> {
	const map: Record<string, SummitLink> = {};
	for (const line of text.split('\n')) {
		if (!line.trim()) continue;
		try {
			const t = JSON.parse(line);
			const id = /[?&]v=([\w-]{11})/.exec(t.youtube ?? '')?.[1];
			if (id && t.wiki && t.transcript) map[id] = { wiki: t.wiki, transcript: t.transcript };
		} catch { /* skip a bad line */ }
	}
	return map;
}

export async function summitLinks(): Promise<Record<string, SummitLink>> {
	try {
		const res = await fetch(`${SUMMIT}/wiki/talks.jsonl`, { signal: AbortSignal.timeout(15000) });
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const map = parseTalksJsonl(await res.text());
		// A near-empty answer means a broken file: use the copy.
		if (Object.keys(map).length > 300) return map;
	} catch (e) {
		console.warn(`summit talks.jsonl not available (${(e as Error).message}); using src/data/summit-wiki-links.json`);
	}
	return fallback as Record<string, SummitLink>;
}

/** Page for people: the summit site serves the same path without `.md`, with a trailing slash. */
export const humanUrl = (path: string) => `${SUMMIT}${path.replace(/\.md$/, '')}/`;
