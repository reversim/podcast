#!/usr/bin/env node
// Writes mcp/seed.sql: all episodes (show notes, guests, topics) and transcript passages, for the MCP server's D1 database.
// Run: node scripts/mcp-export.mjs, then in mcp/: npm run seed:local (or seed:remote).
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://www.reversim.com';
const PASSAGE_CHARS = 900; // about one minute of speech
const readJson = (p) => (existsSync(join(ROOT, p)) ? JSON.parse(readFileSync(join(ROOT, p), 'utf8')) : {});
const catalog = readJson('src/data/catalog.json');
const audioMeta = readJson('src/data/audio-meta.json');

const q = (v) => (v === null || v === undefined || v === '' ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''").replace(/\b(BEGIN|COMMIT|SAVEPOINT|ROLLBACK)(\s+TRANSACTION|\s+TO)\b/gi, '$1\u200b$2')}'`); // wrangler rejects a file with the words BEGIN TRANSACTION, even inside text

function plain(body) {
  return body
    .replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<(br|\/p|\/div|\/li|\/h\d)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\(([^)]*)\)/g, '$1 ($2)')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
}

// Groups transcript lines ("[MM:SS] **speaker**: text") into passages of about one minute.
export function toPassages(raw) {
  const passages = [];
  let cur = null;
  for (const line of raw.split('\n')) {
    const m = /^\[(\d{1,3}(?::\d{2}){1,2})\]\s*(?:\*\*(.+?)\*\*\s*:?)?\s*(.*)$/.exec(line.trim());
    if (!m || !m[3]) continue;
    const start = m[1].split(':').reduce((a, p) => a * 60 + Number(p), 0);
    const text = `${m[2] ? m[2].replace(/:$/, '') + ': ' : ''}${m[3].trim()}`;
    if (!cur || cur.text.length + text.length > PASSAGE_CHARS) {
      cur = { start, text };
      passages.push(cur);
    } else cur.text += '\n' + text;
  }
  return passages;
}

const TOPIC_LABELS = {
  ai: 'AI, LLMs ו-Machine Learning', data: 'Data Engineering ו-Analytics', architecture: 'ארכיטקטורה ו-Backend', infra: 'תשתיות, DevOps ו-Cloud',
  databases: 'מסדי נתונים ו-Storage', frontend: 'Frontend ו-Mobile', security: 'אבטחת מידע', languages: 'שפות תכנות וכלי פיתוח',
  quality: 'בדיקות, איכות ו-Observability', management: 'ניהול הנדסה ותרבות ארגונית', career: 'קריירה והתפתחות אישית',
  product: 'מוצר ו-Startups', opensource: 'קוד פתוח וקהילה', lowlevel: 'חומרה, מערכות הפעלה ו-Low Level',
};

// Topics (synthesis pages), guests, links and approved predictions.
function extras(out) {
  const ids = new Set(readdirSync(join(ROOT, 'src/content/posts')).map((f) => f.replace(/\.md$/, '').toLowerCase()));
  const dir = join(ROOT, 'wiki/data/synth/topic');
  if (existsSync(dir)) for (const f of readdirSync(dir).sort()) {
    const t = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    out.push(`INSERT INTO topics VALUES (${[t.key, TOPIC_LABELS[t.key] ?? t.key, t.episodes, t.overview.join('\n\n'), t.views.join('\n'), JSON.stringify(t.start_here), `${SITE}/topics/${t.key}.html`].map(q).join(', ')});`);
  }
  const guests = new Map();
  for (const [id, c] of Object.entries(catalog)) for (const g of c.guests ?? []) {
    const name = g.name_he || g.name_en;
    if (!name || !ids.has(id)) continue;
    const e = guests.get(name) ?? { name, en: g.name_en, company: g.company, role: g.role, eps: [] };
    e.eps.push(id); guests.set(name, e);
  }
  for (const g of guests.values()) out.push(`INSERT INTO guests VALUES (${[g.name, g.en && g.en !== g.name ? g.en : null, g.company, g.role, JSON.stringify(g.eps)].map(q).join(', ')});`);
  const seen = new Set();
  for (const l of readJson('src/data/links.json')) {
    const id = String(l.episode).toLowerCase();
    if (!ids.has(id) || seen.has(id + l.url)) continue;
    seen.add(id + l.url);
    out.push(`INSERT INTO links VALUES (${[id, l.url, l.text, l.domain, l.kind, l.time].map(q).join(', ')});`);
  }
  const pdir = join(ROOT, 'wiki/data/predictions');
  if (existsSync(pdir)) for (const f of readdirSync(pdir).sort()) {
    const r = JSON.parse(readFileSync(join(pdir, f), 'utf8'));
    for (const p of r.predictions) if (p.approved_status)
      out.push(`INSERT INTO predictions VALUES (${[r.id.toLowerCase(), p.n, p.by, p.text, p.sec, String(p.about_year), p.topic, p.approved_status, p.evidence, JSON.stringify(p.sources)].map(q).join(', ')});`);
  }
}

function main() {
  const out = [];
  let episodes = 0, withTranscript = 0, passages = 0;
  for (const f of readdirSync(join(ROOT, 'src/content/posts')).sort()) {
    if (!f.endsWith('.md')) continue;
    const raw = readFileSync(join(ROOT, 'src/content/posts', f), 'utf8');
    const end = raw.indexOf('\n---', 3);
    const head = raw.slice(0, end), body = raw.slice(end + 4);
    const field = (k) => new RegExp(`^${k}:\\s*["']?(.+?)["']?\\s*$`, 'm').exec(head)?.[1];
    const audio = field('audio_url');
    if (!audio || field('draft') === 'true') continue;
    const id = f.replace(/\.md$/, '').toLowerCase();
    const date = (field('date') ?? '').slice(0, 10);
    const legacy = field('legacy_path');
    const path = legacy ? (legacy.startsWith('/') ? legacy : `/${legacy}`).replace(/\.html$/, '') : `/${date.slice(0, 4)}/${date.slice(5, 7)}/${id}`;
    const c = catalog[id] ?? {};
    const guests = (c.guests ?? []).map((g) => [g.name_he, g.name_en && g.name_en !== g.name_he ? `(${g.name_en})` : '', g.company ? `— ${[g.role, g.company].filter(Boolean).join(', ')}` : ''].filter(Boolean).join(' ')).join('; ');
    const companies = [...new Set([...(c.guests ?? []).map((g) => g.company), ...(c.companies ?? [])].filter(Boolean))].join(', ');
    const tFile = join(ROOT, 'transcripts', `${id}.md`);
    const ps = existsSync(tFile) ? toPassages(readFileSync(tFile, 'utf8')) : [];
    const notes = plain(body).slice(0, 20000);
    const title = field('title') ?? id;
    out.push(`INSERT INTO episodes VALUES (${[id, Number(field('episode')) || null, title, date, `${SITE}${path}.html`, audio, audioMeta[audio]?.seconds ?? null, c.kind, guests, companies, (c.topics ?? []).join(', '), c.hook, notes || title, ps.length ? 1 : 0].map(q).join(', ')});`);
    out.push(`INSERT INTO episodes_fts (id, title, guests, companies, hook, notes) VALUES (${[id, title, guests || ' ', companies || ' ', c.hook || ' ', notes || ' '].map(q).join(', ')});`);
    for (const p of ps) out.push(`INSERT INTO passages (episode_id, start, text) VALUES (${q(id)}, ${p.start}, ${q(p.text)});`);
    episodes++; passages += ps.length; if (ps.length) withTranscript++;
  }
  extras(out);
  out.push(`INSERT INTO passages_fts (rowid, text) SELECT rowid, text FROM passages;`);
  writeFileSync(join(ROOT, 'mcp/seed.sql'), out.join('\n') + '\n');
  console.log(`mcp/seed.sql: ${episodes} episodes, ${withTranscript} with a transcript, ${passages} passages`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
