// Predictions ledger: wiki/data/predictions/<episode id>.json (scripts/wiki-predictions.py).
// A status is public only when Ran approved it (approved_status). Claude's proposals stay in docs/predictions-review.md.
import { getAllPosts, getPostPath } from './posts';
import { SITE } from './agentEpisodes';
import { mmss } from './wiki';
import { idKey } from './wikiSynth';

export type Status = 'came_true' | 'partly' | 'no' | 'too_early';
export const STATUS_LABEL: Record<Status, string> = { came_true: 'התגשם', partly: 'התגשם חלקית', no: 'לא התגשם', too_early: 'מוקדם לדעת' };

export interface Prediction {
	n: number; by: string; text: string; sec: number; about_year: number | string | null; topic: string;
	approved_status: Status | null; evidence: string; sources: string[]; proposed_status: string;
}
export interface PredictionEpisode {
	id: string; episode: number | null; year_recorded: number | null; predictions: Prediction[];
	title: string; url: string; // the episode page
}

const files = import.meta.glob('../../wiki/data/predictions/*.json', { eager: true, import: 'default' }) as Record<string, Omit<PredictionEpisode, 'title' | 'url'>>;

export async function predictionEpisodes(): Promise<PredictionEpisode[]> {
	const posts = new Map((await getAllPosts()).map((p) => [idKey(p.id), p]));
	return Object.values(files).map((f) => {
		const post = posts.get(idKey(f.id))!;
		return { ...f, title: post.data.title.replace(/^"|"$/g, ''), url: `${getPostPath(post)}.html` };
	}).sort((a, b) => (a.year_recorded ?? 0) - (b.year_recorded ?? 0));
}

export async function predictionsMarkdown(): Promise<string> {
	const eps = await predictionEpisodes();
	const all = eps.flatMap((e) => e.predictions);
	const lines = ['# תחזיות בפרקי Carburetor: מה חזינו ומה קרה', '',
		'> עמוד זה נוצר אוטומטית על ידי מודל שפה מהתמלולים. ייתכנו בו שגיאות. סטטוס מופיע רק אחרי שרן תבורי בדק ואישר אותו. לפני ציטוט כדאי לבדוק מול הפרק.', '',
		`- ${SITE}/wiki/predictions.html`, `- תחזיות: ${all.length}, עם סטטוס מאושר: ${all.filter((p) => p.approved_status).length}`, ''];
	for (const e of eps) {
		lines.push(`## [${e.title}](${SITE}${e.url})`, '');
		for (const p of e.predictions) {
			const st = p.approved_status ? STATUS_LABEL[p.approved_status] : 'טרם נבדק';
			lines.push(`- [${mmss(p.sec)}](${SITE}${e.url}#t=${p.sec}) ${p.by}: ${p.text} (על ${p.about_year === 'unspecified' ? 'שנה לא מוגדרת' : p.about_year}) — **${st}**`);
			if (p.approved_status && p.evidence) lines.push(`  - ${p.evidence}`, ...p.sources.map((u) => `  - ${u}`));
		}
		lines.push('');
	}
	return lines.join('\n');
}
