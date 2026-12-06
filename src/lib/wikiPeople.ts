// Guest and company pages of the wiki. Groups come from the catalog (the same ones as /guests.html and /companies.html);
// each page adds what the wiki knows: summaries, technologies, and the Summit talks of a guest.
import { getAllPosts } from './posts';
import { attachSummitTalks, buildCompanyIndex, buildGuestIndex, catalog, type IndexGroup } from './catalog';
import { wikiEpisodes, WIKI_NOTICE, episodeLabel, type WikiEpisode } from './wiki';
import { idKey } from './wikiSynth';
import { SITE } from './agentEpisodes';
import { humanUrl, summitLinks, type SummitLink } from './summit-wiki';
import summit from '../data/summit-talks.json';

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9א-ת]+/g, '-').replace(/^-+|-+$/g, '');

/** A stable URL slug for each group: the English name when there is one, else the Hebrew name. Duplicates get -2, -3. */
export function assignSlugs(groups: IndexGroup[]): Map<string, string> {
	const used = new Map<string, number>();
	const out = new Map<string, string>();
	for (const g of groups) {
		const base = slugify(g.altName ?? g.name) || slugify(g.name) || 'x';
		const n = (used.get(base) ?? 0) + 1;
		used.set(base, n);
		out.set(g.key, n === 1 ? base : `${base}-${n}`);
	}
	return out;
}

export interface Person {
	group: IndexGroup;
	slug: string;
	episodes: WikiEpisode[]; // with a wiki entry, newest first
	technologies: string[]; // the most frequent in these episodes
	talks: { title: string; year: number; youtube: string; wiki?: string; transcript?: string }[];
}

function topTech(eps: WikiEpisode[], n = 10): string[] {
	const c = new Map<string, number>();
	for (const e of eps) for (const t of new Set(e.rec.technologies)) c.set(t, (c.get(t) ?? 0) + 1);
	return [...c.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([t]) => t);
}

async function base() {
	const posts = await getAllPosts();
	const ids = new Set(posts.map((p) => p.id));
	const wiki = new Map((await wikiEpisodes()).map((e) => [idKey(e.rec.id), e]));
	return { ids, wiki, links: await summitLinks() };
}

function toPerson(group: IndexGroup, slug: string, wiki: Map<string, WikiEpisode>, links: Record<string, SummitLink>): Person {
	const episodes = group.episodes.map((e) => wiki.get(idKey(e.id))).filter((e): e is WikiEpisode => !!e).sort((a, b) => b.post.data.date.getTime() - a.post.data.date.getTime());
	const talks = (group.links ?? []).map((l) => {
		const vid = /[?&]v=([\w-]{11})/.exec(l.href)?.[1] ?? '';
		const year = Number(/(\d{4})/.exec(l.meta ?? '')?.[1] ?? 0);
		return { title: l.label, year, youtube: l.href, wiki: links[vid] && humanUrl(links[vid].wiki), transcript: links[vid] && humanUrl(links[vid].transcript) };
	});
	return { group, slug, episodes, technologies: topTech(episodes), talks };
}

export async function guestPages(): Promise<Person[]> {
	const { ids, wiki, links } = await base();
	const groups = attachSummitTalks(buildGuestIndex(catalog, ids), summit.talks);
	const slugs = assignSlugs(groups);
	return groups.map((g) => toPerson(g, slugs.get(g.key)!, wiki, links)).filter((p) => p.episodes.length);
}

export async function companyPages(): Promise<Person[]> {
	const { ids, wiki, links } = await base();
	const groups = buildCompanyIndex(catalog, ids);
	const slugs = assignSlugs(groups);
	return groups.map((g) => toPerson(g, slugs.get(g.key)!, wiki, links)).filter((p) => p.episodes.length);
}

export function personMarkdown(kind: 'guests' | 'companies', p: Person): string {
	const url = `${SITE}/wiki/${kind}/${p.slug}.html`;
	const lines = [`# ${p.group.name}${p.group.altName ? ` (${p.group.altName})` : ''}`, '', `> ${WIKI_NOTICE}`, '', `- ${url}`];
	if (p.technologies.length) lines.push(`- טכנולוגיות בפרקים: ${p.technologies.join(', ')}`);
	lines.push('', '## פרקים', '');
	for (const e of p.episodes) lines.push(`- [${episodeLabel(e)}](${SITE}/wiki/episodes/${e.slug}.md): ${e.rec.summary.split(/(?<=[.!?])\s/)[0]}`);
	if (p.talks.length) {
		lines.push('', '## הרצאות ב-Reversim Summit', '');
		for (const t of p.talks) lines.push(`- ${t.title} (${t.year}): [וידאו](${t.youtube})${t.wiki ? `, [סיכום](${t.wiki})` : ''}${t.transcript ? `, [תמלול](${t.transcript})` : ''}`);
	}
	return lines.join('\n') + '\n';
}
