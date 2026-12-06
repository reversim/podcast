#!/usr/bin/env node
// Builds src/data/links.json: every outside link in the show notes, with the episode, the time in the episode,
// and who presented that part. No LLM: the show notes are already structured ("[00:46] רן - חדשות ..." then the links).
// Run: node scripts/links-catalog.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const POSTS = join(ROOT, 'src/content/posts');
const OUT = join(ROOT, 'src/data/links.json');

// Hosts and co-hosts. The first word after a timestamp, before " - ", names the presenter.
const PRESENTERS = { 'רן': 'Ran Tavory', 'אורי': 'Ori Lahav', 'דותן': 'Dotan Nahum', 'אלון': 'Alon Nativ', 'נתי': 'Nati Shalom' };
const SKIP_DOMAINS = /(^|\.)(reversim\.com|linkedin\.com|facebook\.com|twitter\.com|x\.com|riverside\.fm|riverside\.com|youtube\.com|youtu\.be|wikipedia\.org|archive\.org|libsyn\.com|blogger\.com|blogspot\.com|spotify\.com|apple\.com|google\.com|goo\.gl|bit\.ly|t\.co)$/i;
// The video and Wikipedia links are real recommendations too; keep them, but mark the kind.
const KEEP_KIND = /(^|\.)(youtube\.com|youtu\.be|wikipedia\.org)$/i;
// Older notes have no brackets: "1:05 - text" at the start of a line.
const TS_PLAIN = /^\s*(?:(\d{1,2}):)?(\d{1,2}):(\d\d)\s*[-–]\s/;
const TS = /\[(?:(\d+):)?(\d+):(\d\d)\]\s*([^\s\-–]+)?\s*[-–]?/g;

function clean(url) {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return null;
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid|ref$|source$)/i.test(k)) u.searchParams.delete(k);
    u.hash = u.hash.startsWith('#:~:text') ? '' : u.hash;
    return u.toString();
  } catch { return null; }
}

function kind(url, host) {
  if (/(^|\.)github\.com$/.test(host)) return /^\/[^/]+\/[^/]+\/?$/.test(new URL(url).pathname) ? 'github-repo' : 'github';
  if (/(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(host)) return 'video';
  if (/wikipedia\.org$/.test(host)) return 'wikipedia';
  if (/(^|\.)(arxiv\.org|acm\.org|ieee\.org|nature\.com)$/.test(host)) return 'paper';
  if (/(^|\.)(medium\.com|substack\.com|dev\.to)$/.test(host) || /\/(blog|post|posts|news|20\d\d)\b/.test(new URL(url).pathname)) return 'article';
  return 'site';
}

const links = [];
for (const f of readdirSync(POSTS).sort()) {
  if (!f.endsWith('.md')) continue;
  const raw = readFileSync(join(POSTS, f), 'utf8');
  const end = raw.indexOf('\n---', 3);
  const head = raw.slice(0, end), body = raw.slice(end + 4);
  const field = (k) => new RegExp(`^${k}:\\s*["']?(.+?)["']?\\s*$`, 'm').exec(head)?.[1];
  if (field('draft') === 'true') continue;
  const id = f.replace(/\.md$/, '').toLowerCase();
  if (/^summit \d{4}/i.test(field('title') ?? '')) continue;
  const $ = cheerio.load(`<div id="r">${body}</div>`, null, false);
  let time = null, presenter = '';
  const seen = new Set();
  const walk = (node) => {
    if (node.type === 'text') {
      const plain = TS_PLAIN.exec(node.data);
      if (plain && !/\[\d/.test(node.data.slice(0, 3))) { time = (plain[1] ? +plain[1] * 3600 : 0) + +plain[2] * 60 + +plain[3]; presenter = ''; }
      for (const m of node.data.matchAll(TS)) {
        time = (m[1] ? +m[1] * 3600 : 0) + +m[2] * 60 + +m[3];
        presenter = PRESENTERS[m[4]] ?? '';
      }
      return;
    }
    if (node.type !== 'tag') return;
    if (node.name === 'a') {
      const href = clean(($(node).attr('href') ?? '').trim());
      const text = $(node).text().replace(/\s+/g, ' ').trim();
      if (!href || !text) return;
      const host = new URL(href).hostname.replace(/^www\./, '');
      if (SKIP_DOMAINS.test(host) && !KEEP_KIND.test(host)) return;
      if (/linkedin\.com\/in\//.test(href)) return;
      const key = href.split('#')[0];
      if (seen.has(key)) return;
      seen.add(key);
      // Rating marks next to the link.
      const around = ($(node).parent().text() ?? '').slice(0, 400);
      const rating = /🔥/.test(around) ? 'fire' : /💩/.test(around) ? 'poop' : '';
      links.push({ episode: id, episode_number: Number(field('episode')) || null, date: (field('date') ?? '').slice(0, 10), time, presenter, url: href, domain: host, text: text.slice(0, 160), kind: kind(href, host), ...(rating ? { rating } : {}) });
      return;
    }
    for (const c of node.children ?? []) walk(c);
  };
  for (const c of $('#r')[0].children) walk(c);
}
writeFileSync(OUT, JSON.stringify(links) + '\n');
const by = (k) => links.reduce((a, l) => ((a[l[k]] = (a[l[k]] ?? 0) + 1), a), {});
console.log(`${links.length} links in ${new Set(links.map((l) => l.episode)).size} episodes → ${OUT}`);
console.log('kinds', by('kind'), 'with presenter', links.filter((l) => l.presenter).length, 'with time', links.filter((l) => l.time != null).length);
console.log('top domains', Object.entries(by('domain')).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([d, n]) => `${d}:${n}`).join(' '));
