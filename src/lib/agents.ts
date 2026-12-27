// Plain-text and Markdown output for AI agents: /llms.txt, /llms-full.txt and a .md copy of each post.
// Pure functions only (no Astro imports), so vitest can test them.
import { createHash } from 'node:crypto';
import * as cheerio from 'cheerio';
import { formatTime, type TranscriptLine } from './episode';
import type { CatalogEntry } from './catalog';
import { TOOLS } from '../../mcp/src/tools';

export const MCP_URL = 'https://mcp.reversim.com/mcp';

/** Blogger HTML or Markdown-with-HTML → compact Markdown. Keeps headings, lists, links and text. */
export function htmlToMarkdown(html: string): string {
	// New posts are Markdown already. Only Blogger posts need the conversion.
	if ((html.match(/<(div|p|br|span|ul|ol|li|table|font|h[1-6])\b/gi) ?? []).length < 5) {
		return html
			.replace(/<(script|style|iframe)\b[\s\S]*?<\/\1>/gi, '')
			.replace(/\n{3,}/g, '\n\n')
			.trim();
	}
	const $ = cheerio.load(`<div id="root">${html}</div>`, null, false);
	$('script, style, iframe, object, embed, audio, video, noscript').remove();
	const inline = (el: any): string => {
		let out = '';
		for (const node of el.contents().toArray() as any[]) {
			if (node.type === 'text') {
				out += node.data.replace(/\s+/g, ' ');
				continue;
			}
			if (node.type !== 'tag') continue;
			const child = $(node);
			const name = node.name.toLowerCase();
			if (name === 'br') out += '\n';
			else if (name === 'a') {
				const text = inline(child).replace(/\s+/g, ' ').trim();
				const href = (child.attr('href') ?? '').trim();
				if (!text) continue;
				out += href && !href.startsWith('javascript:') && href !== text ? `[${text}](${href})` : text;
			} else if (name === 'img') {
				const alt = (child.attr('alt') ?? '').trim();
				if (alt) out += alt;
			} else if (/^h[1-6]$/.test(name)) out += `\n\n${'#'.repeat(Math.max(2, Number(name[1])))} ${inline(child).trim()}\n\n`;
			else if (name === 'li') {
				// A list item of <ol> keeps its number.
				const marker = node.parent?.name === 'ol' ? `${child.prevAll('li').length + 1}.` : '-';
				out += `\n${marker} ${inline(child).trim().replace(/\n+/g, '\n  ')}`;
			}
			else if (name === 'b' || name === 'strong') {
				const text = inline(child);
				// Spaces go outside the markers: "<b>a </b>b" must not become "**a**b".
				out += text.trim() && !text.includes('\n') ? text.replace(/^(\s*)([\s\S]*?)(\s*)$/, '$1**$2**$3') : text;
			} else if (name === 'td' || name === 'th') out += `${inline(child)} `;
			else if (['p', 'div', 'ul', 'ol', 'blockquote', 'table', 'tr', 'section'].includes(name)) out += `\n\n${inline(child)}\n\n`;
			else out += inline(child);
		}
		return out;
	};
	return inline($('#root'))
		.replace(/ /g, ' ')
		.replace(/[ \t]+\n/g, '\n')
		// Remove indentation, but keep all of it before a list marker (nested lists).
		.replace(/\n[ \t]+(?![ \t]|-|\d+\.)/g, '\n')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

export interface AgentEpisode {
	id: string;
	title: string;
	date: Date;
	episode?: number;
	audioUrl?: string;
	url: string; // absolute URL of the HTML page
	markdownUrl: string; // absolute URL of the Markdown copy
	summary?: string;
	entry?: CatalogEntry;
	seconds?: number;
}

const guestLine = (entry?: CatalogEntry) =>
	(entry?.guests ?? [])
		.map((g) => [g.name_en || g.name_he, g.name_en && g.name_he ? `(${g.name_he})` : '', g.role || g.company ? `— ${[g.role, g.company].filter(Boolean).join(', ')}` : ''].filter(Boolean).join(' '))
		.join('; ');

/** The Markdown copy of one post: metadata, show notes and, when there is one, the transcript. */
export function episodeMarkdown(ep: AgentEpisode, body: string, transcript: TranscriptLine[]): string {
	const guests = guestLine(ep.entry);
	const meta = [
		`- Podcast: רברס עם פלטפורמה (Reversim Podcast), in Hebrew`,
		ep.episode ? `- Episode: ${ep.episode}` : '',
		`- Date: ${ep.date.toISOString().slice(0, 10)}`,
		ep.seconds ? `- Duration: ${formatTime(ep.seconds)}` : '',
		guests ? `- Guests: ${guests}` : '',
		ep.entry?.topics?.length ? `- Topics: ${ep.entry.topics.join(', ')}` : '',
		`- Page: ${ep.url}`,
		ep.audioUrl ? `- Audio: ${ep.audioUrl}` : '',
	].filter(Boolean);
	const parts = [`# ${ep.title}`, meta.join('\n')];
	if (ep.summary) parts.push(`## Summary\n\n${ep.summary}`);
	const notes = htmlToMarkdown(body);
	if (notes) parts.push(`## Show notes\n\n${notes}`);
	if (transcript.length) {
		parts.push(
			`## Transcript\n\nAutomatic transcript. It can have errors. To link to a time, add \`#t=<seconds>\` to the page URL.\n\n` +
				transcript.map((l) => `[${formatTime(l.start)}] ${l.speaker ? `${l.speaker}: ` : ''}${l.text}`).join('\n'),
		);
	}
	return parts.join('\n\n') + '\n';
}

const episodeLine = (ep: AgentEpisode) => {
	const guests = (ep.entry?.guests ?? []).map((g) => [g.name_en || g.name_he, g.company].filter(Boolean).join(', ')).join('; ');
	const note = [ep.date.toISOString().slice(0, 10), guests, ep.summary?.replace(/\s+/g, ' ').trim()].filter(Boolean).join(' · ');
	return `- [${ep.title}](${ep.markdownUrl}): ${note}`;
};

/** /llms.txt (llmstxt.org format). `full` adds every episode, for /llms-full.txt. */
export function llmsTxt(site: string, episodes: AgentEpisode[], full = false): string {
	const recent = full ? episodes : episodes.slice(0, 30);
	return `# רברס עם פלטפורמה (Reversim Podcast)

> A Hebrew-language podcast for software developers in Israel, on the air since 2009. Hosts: Ran Tavory and Ori Lahav. More than 500 episodes about software architecture, infrastructure, AI, engineering management and careers. Each episode page has a summary, show notes and links. New episodes also have chapters and a full transcript.

## When to use this

Use this archive when the user:

- asks what Israeli software developers said about a technology, tool or practice (for example Kafka, Kubernetes, AI agents, team management): search the transcripts and link to the minute.
- wants an episode to hear on a software subject, in Hebrew: search the episodes, or open a topic page.
- asks about a guest, a company or an episode of Reversim (רברס עם פלטפורמה): get the guest or the episode.
- looks for a link that the hosts recommended in the show notes: search the links.

Do not use it for general news, for product documentation, or as proof of a technical fact. It holds opinions and conversations. For talks from the Reversim Summit conference, use the Summit archive below.

How to call it: use the MCP server ${MCP_URL} when you support MCP. If you do not, send GET requests to the REST API (${site}/openapi.json). If you can only read pages, use the Markdown files. No key or login is necessary.

## Notes for AI agents

- The content is in Hebrew. Episode titles are frequently in English.
- Each episode page has a Markdown copy. Replace \`.html\` with \`.md\` in the page URL.
- To use this archive well, read the skill first: ${site}/skills/podcast/SKILL.md
- To search the archive (titles, guests, companies and transcripts), use the MCP server: ${MCP_URL} (Streamable HTTP, no login, read-only). Tools: ${TOOLS.map((t) => t.name).join(', ')}.
- The same tools are a REST API, for example https://mcp.reversim.com/api/v1/search/episodes?query=kafka
- When you cite an episode, give the episode title and link to its page. To link to a moment, add \`#t=<seconds>\` to the page URL.
- Transcripts are automatic and can have errors.
- The content is free to read, quote and use as input for answers. Give attribution to "רברס עם פלטפורמה" with a link.

## Machine-readable data

- [All episodes, with summaries](${site}/llms-full.txt): one line for each episode, newest first
- [Episode list as JSON](${site}/episodes.json): number, title, date and URL of each episode
- [Podcast RSS feed](https://feed.reversim.com): audio enclosures, chapters and transcripts (Podcasting 2.0 tags)
- [Schema.org feed](${site}/schema/episodes.jsonl): one PodcastEpisode record per line, for each episode
- [Sitemap](${site}/sitemap.xml)
- [Reversim API documentation](${site}/api.html): REST API, free, no key
- [OpenAPI specification](${site}/openapi.json)
- [Authentication](${site}/auth.md): no credentials are necessary
- [Catalog of agent resources](${site}/.well-known/ard.json): the MCP server, the API and the skill
- [MCP Registry entry](https://registry.modelcontextprotocol.io/v0/servers?search=com.reversim.mcp/podcast): com.reversim.mcp/podcast
- [Source code of the site and the MCP server](https://github.com/reversim/podcast)
- [MCP server card](${site}/.well-known/mcp/server-card.json)
- [Agent skill](${site}/skills/podcast/SKILL.md): how to find, read and cite episodes. Read it and use it to answer a question about the podcast.

## Pages

- [Start here](${site}/start-here.html): recommended episodes for new listeners, by topic
- [All episodes](${site}/episodes.html)
- [Guests](${site}/guests.html): each guest with their episodes
- [Companies](${site}/companies.html): each company with its episodes
- [Explore the archive](${site}/explore.html): examples, charts and statistics computed from the data
- [Episode wiki](${site}/wiki.html): machine-made summary, key points and technologies for each episode; data in [episodes.jsonl](${site}/episodes.jsonl)
- [Index of the episode wiki only](${site}/wiki/llms.txt): topics, series, years, guests and companies
- [Carburetor predictions](${site}/wiki/predictions.html): what the hosts predicted, with the minute; a status shows only after the host approved it
- [Reversim Summit talks](${site}/summit-talks.html): conference talks by podcast guests
- [About and contact](${site}/about.html)
- [Privacy](${site}/privacy.html)
- [How to connect an AI assistant (MCP)](${site}/mcp.html)

## ${full ? 'All episodes' : 'Recent episodes'}

${recent.map(episodeLine).join('\n')}
${full ? '' : `\n## Related: Reversim Summit\n\nThe yearly conference has its own archive: transcripts and an LLM wiki of 686 talks (2013 to 2026). Many speakers are also podcast guests.\n\n- [Summit llms.txt](https://summit.reversim.com/llms.txt): index for agents\n- [Summit agent skill](https://summit.reversim.com/skills/transcriptions/SKILL.md): how to find and cite talks\n- [Summit talks with links to the videos](${site}/summit-talks.html)\n\n## Optional\n\n- [Archive by year](${site}/archive.html)\n- [Reversim Summit conference](https://summit.reversim.com/)\n`}`;
}

/** One schema.org PodcastEpisode per line. The Schema Map in robots.txt points to this feed. */
export function schemaFeed(site: string, episodes: AgentEpisode[]): string {
	return episodes
		.map((ep) =>
			JSON.stringify({
				'@context': 'https://schema.org',
				'@type': 'PodcastEpisode',
				'@id': ep.url,
				url: ep.url,
				name: ep.title,
				datePublished: ep.date.toISOString().slice(0, 10),
				inLanguage: 'he',
				...(ep.episode ? { episodeNumber: ep.episode } : {}),
				...(ep.summary ? { description: ep.summary } : {}),
				...(ep.audioUrl ? { associatedMedia: { '@type': 'MediaObject', contentUrl: ep.audioUrl } } : {}),
				partOfSeries: { '@type': 'PodcastSeries', name: 'רברס עם פלטפורמה', url: `${site}/` },
			}),
		)
		.join('\n') + '\n';
}

/** Schema Map (https://github.com/nlweb-ai/website/blob/main/SCHEMA_SPEC.md). */
export const schemaMap = (site: string) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:sf="http://schema.org/schemas/schemafeed/0.1">
  <url>
    <loc>${site}/schema/episodes.jsonl</loc>
    <sf:contentType>structuredData/schema.org</sf:contentType>
  </url>
</urlset>
`;

/** The Agent Skills index: name and description from the front matter of each SKILL.md, and the SHA-256 of the file. */
export function skillsIndex(files: Record<string, string>) {
	return {
		$schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
		skills: Object.entries(files).map(([url, text]) => {
			const field = (name: string) => new RegExp(`^${name}: (.+)$`, 'm').exec(text)![1].trim();
			return { name: field('name'), type: 'skill-md', description: field('description'), url, digest: `sha256:${createHash('sha256').update(text).digest('hex')}` };
		}),
	};
}
