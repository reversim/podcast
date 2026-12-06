// Every number on the Explore page comes from this file, computed at build time from the site's own data.
import { getAllPosts, getPostPath } from './posts';
import { catalog, companyKey, TOPIC_LABELS } from './catalog';
import { getAudioMeta } from './audioMeta';
import { getTranscript } from './transcripts';
import { wikiEpisodes, mmss, episodeLabel } from './wiki';
import linksJson from '../data/links.json';
import summitStats from '../data/summit-year-stats.json';

// Must stay equal to AI_WORDS in scripts/summit-explore-sync.mjs (the Summit side uses the same rule).
const AI_WORDS = new Set(['ai', 'llm', 'llms', 'gpt', 'chatgpt', 'openai', 'claude', 'copilot', 'rag', 'agentic', 'anthropic', 'mcp', 'genai', 'gemini']);
export const isAi = (items: string[]) => items.some((t) => t.toLowerCase().split(/[^a-z0-9]+/).some((w) => AI_WORDS.has(w)));

const KIND_LABEL: Record<string, string> = { interview: 'שיחות עם אורחים', bumpers: 'Bumpers', carburetor: 'Carburetor', other: 'אחר' };
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

const TECHS: [string, RegExp][] = [
	['Docker', /^docker/i], ['Kubernetes', /^(kubernetes|k8s)/i], ['Hadoop', /hadoop/i], ['Kafka', /kafka/i],
	['React', /^react(\.js|js)?$/i], ['Python', /^python/i], ['Node.js', /^node(\.js|js)?$/i], ['Rust', /^rust$/i],
	['PostgreSQL', /postgres/i], ['MongoDB', /mongo/i], ['Elasticsearch', /elasticsearch|opensearch/i],
];

export async function exploreData() {
	const posts = (await getAllPosts()).filter((p) => !p.data.draft);
	const eps = posts.filter((p) => (catalog[p.id]?.kind ?? 'other') !== 'summit');
	const summitAudio = posts.length - eps.length;
	const year = (p: (typeof posts)[number]) => p.data.date.getFullYear();
	const years = [...new Set(eps.map(year))].sort();
	const count = (pred: (p: (typeof posts)[number]) => boolean, y: number) => eps.filter((p) => year(p) === y && pred(p)).length;

	// 1. Episodes for each year and series
	const kinds = ['interview', 'bumpers', 'carburetor', 'other'];
	const perYear = kinds.map((k) => ({ name: KIND_LABEL[k], values: years.map((y) => count((p) => (catalog[p.id]?.kind ?? 'other') === k, y)) }));

	// 2. Average length for each year (minutes), years with 3 or more measured episodes
	const avgLen = years.map((y) => {
		const s = eps.filter((p) => year(p) === y).map((p) => getAudioMeta(p.data.audio_url)?.seconds).filter((n): n is number => !!n);
		return s.length >= 3 ? Math.round(s.reduce((a, b) => a + b, 0) / s.length / 60) : null;
	});
	const hours = Math.round(eps.reduce((a, p) => a + (getAudioMeta(p.data.audio_url)?.seconds ?? 0), 0) / 3600);

	// 3. Topics for each year (share of the year's episodes)
	const topicRows = Object.keys(TOPIC_LABELS).map((t) => ({
		label: TOPIC_LABELS[t],
		values: years.map((y) => pct(count((p) => !!catalog[p.id]?.topics.includes(t), y), count(() => true, y))),
	})).sort((a, b) => b.values.reduce((x, y) => x + y, 0) - a.values.reduce((x, y) => x + y, 0));

	// 4. Wiki-based numbers
	const wiki = await wikiEpisodes();
	const wikiYears = [...new Set(wiki.map((e) => e.year))].sort();
	const wikiN = wikiYears.map((y) => wiki.filter((e) => e.year === y).length);
	const aiShare = wikiYears.map((y, i) => pct(wiki.filter((e) => e.year === y && isAi([...e.rec.tags, ...e.rec.technologies, ...e.rec.tools_repos])).length, wikiN[i]));
	const sy = summitStats.years as Record<string, { talks: number; ai: number }>;
	const summitAi = wikiYears.map((y) => (sy[y] ? pct(sy[y].ai, sy[y].talks) : null));
	const techRows = TECHS.map(([name, rx]) => ({
		label: name,
		values: wikiYears.map((y) => wiki.filter((e) => e.year === y && [...e.rec.technologies, ...e.rec.tools_repos].some((t) => rx.test(t.trim()))).length),
	}));

	// 5. Most mentioned companies and technologies
	const tally = (get: (e: (typeof wiki)[number]) => string[], key: (s: string) => string) => {
		const m = new Map<string, { names: Map<string, number>; n: number }>();
		for (const e of wiki) for (const name of new Set(get(e))) {
			const k = key(name);
			const row = m.get(k) ?? { names: new Map(), n: 0 };
			row.n++;
			row.names.set(name, (row.names.get(name) ?? 0) + 1);
			m.set(k, row);
		}
		return [...m.values()].map((r) => ({ label: [...r.names.entries()].sort((a, b) => b[1] - a[1])[0][0], value: r.n })).sort((a, b) => b.value - a.value);
	};
	const topCompanies = tally((e) => e.rec.companies, companyKey).slice(0, 15);
	const topTechs = tally((e) => e.rec.technologies, (s) => s.toLowerCase().trim()).slice(0, 15);

	// 6. Link domains
	const links = linksJson as { domain: string; kind: string; url: string }[];
	const dom = new Map<string, number>();
	for (const l of links) dom.set(l.domain.replace(/^www\./, ''), (dom.get(l.domain.replace(/^www\./, '')) ?? 0) + 1);
	const topDomains = [...dom.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([label, value]) => ({ label, value }));
	const repo = new Map<string, number>();
	// github.com/features, /orgs, /topics and similar are product pages, not repositories.
	const NOT_OWNER = new Set(['features', 'orgs', 'topics', 'sponsors', 'about', 'pricing', 'marketplace', 'apps', 'settings', 'enterprise', 'collections', 'trending', 'explore', 'login', 'join', 'security', 'customer-stories', 'readme', 'resources', 'solutions']);
	for (const l of links) {
		const m = l.url.match(/^https?:\/\/(?:www\.)?github\.com\/([^/?#]+\/[^/?#]+)/i);
		if (m && !NOT_OWNER.has(m[1].split('/')[0].toLowerCase())) { const k = m[1].replace(/\.git$/, ''); repo.set(k, (repo.get(k) ?? 0) + 1); }
	}
	const topRepos = [...repo.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([label, value]) => ({ label, value }));

	// 7. Recurring guests
	const guests = new Map<string, { name: string; n: number }>();
	for (const p of eps) for (const g of catalog[p.id]?.guests ?? []) {
		const key = (g.name_en || g.name_he).toLowerCase();
		const r = guests.get(key) ?? { name: g.name_en || g.name_he, n: 0 };
		r.n++;
		guests.set(key, r);
	}
	const topGuests = [...guests.values()].sort((a, b) => b.n - a.n).slice(0, 12).map((g) => ({ label: g.name, value: g.n }));
	const uniqueGuests = guests.size;

	// 8. Search examples: in how many transcripts does a word appear
	const withTranscript = eps.filter((p) => getTranscript(p.id).length);
	const texts = withTranscript.map((p) => getTranscript(p.id).map((l) => l.text).join(' ').toLowerCase());
	const found = (term: string) => texts.filter((t) => t.includes(term.toLowerCase())).length;
	const search = { kafka: found('kafka'), kafkaHe: found('קפקא'), llm: found('llm'), debt: found('חוב טכני'), k8s: found('kubernetes'), k8sHe: found('קוברנטיס') };

	// 9. A real "jump to the minute": a key point of the newest wiki episode that has a transcript
	const latest = wiki.find((e) => e.rec.has_transcript && e.rec.key_points.length > 2);
	const jump = latest && {
		label: episodeLabel(latest),
		url: `${getPostPath(latest.post)}.html#t=${latest.rec.key_points[2].sec}`,
		time: mmss(latest.rec.key_points[2].sec),
		point: latest.rec.key_points[2].point,
	};

	return {
		stats: {
			episodes: eps.length, years: years.length, firstYear: years[0], hours, guests: uniqueGuests, transcripts: withTranscript.length,
			links: links.length, summitAudio, wikiEntries: wiki.length,
		},
		years, perYear, avgLen, topicRows, wikiYears, wikiN, aiShare, summitAi, techRows, topCompanies, topTechs, topDomains, topRepos, topGuests, search, jump,
		summitTalks: Object.values(sy).reduce((a, v) => a + v.talks, 0),
	};
}
