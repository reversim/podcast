// Synthesis pages of the wiki (topic, year and series): the text is written by Claude into wiki/data/synth/<kind>/<key>.json
// with scripts/wiki-synth.py. This file reads it and renders the Markdown copy.
import seriesJson from '../../wiki/data/series.json';
import { SITE } from './agentEpisodes';
import { WIKI_NOTICE, type WikiEpisode, episodeLabel } from './wiki';

export interface Synth {
	kind: 'topic' | 'year' | 'series';
	key: string;
	episodes: number;
	overview: string[];
	timeline: { period: string; text: string }[];
	start_here: { id: string; why: string }[];
	views: string[];
}

const files = import.meta.glob('../../wiki/data/synth/*/*.json', { eager: true, import: 'default' }) as Record<string, Synth>;
const all = Object.values(files);

export function getSynth(kind: Synth['kind'], key: string): Synth | undefined {
	return all.find((s) => s.kind === kind && s.key === key);
}

export const series = seriesJson as Record<string, { title: string; ids: string[] }>;

/** Wiki ids keep a dot in "…68.html"; Astro drops the dot. Compare with this key. */
export const idKey = (id: string) => id.toLowerCase().replace(/\./g, '');

export function synthMarkdown(title: string, url: string, synth: Synth | undefined, episodes: WikiEpisode[]): string {
	const lines = [`# ${title}`, '', `> ${WIKI_NOTICE}`, '', `- ${url}`, `- פרקים: ${episodes.length}`];
	if (synth) {
		lines.push('', '## סקירה', '', ...synth.overview.flatMap((p) => [p, '']));
		if (synth.timeline.length) lines.push('## איך זה השתנה', '', ...synth.timeline.map((t) => `- **${t.period}**: ${t.text}`), '');
		if (synth.views.length) lines.push('## דעות שונות', '', ...synth.views.map((v) => `- ${v}`), '');
		const byId = new Map(episodes.map((e) => [idKey(e.rec.id), e]));
		const start = synth.start_here.map((s) => ({ s, e: byId.get(idKey(s.id)) })).filter((x) => x.e);
		if (start.length) lines.push('## מאיפה להתחיל', '', ...start.map(({ s, e }) => `- [${episodeLabel(e!)}](${SITE}${e!.path}.html): ${s.why}`), '');
	}
	lines.push('## כל הפרקים', '', ...episodes.map((e) => `- [${episodeLabel(e)}](${SITE}/wiki/episodes/${e.slug}.md)`));
	return lines.join('\n') + '\n';
}
