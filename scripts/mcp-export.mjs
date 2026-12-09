#!/usr/bin/env node
// Content of the MCP server's D1 database: episodes (show notes, guests, topics), transcript passages, topics, guests, links, predictions.
// The content is cut into units (one per episode, plus "topics" and "guests"). The table meta keeps a hash of each unit.
//   node scripts/mcp-export.mjs           write mcp/seed.sql (everything; used with schema.sql: `make mcp-full`)
//   node scripts/mcp-export.mjs --delta   read meta from the remote database, write mcp/delta.sql with only the changed units,
//                                         and apply it (`make mcp-update`). A new episode writes some hundred rows, not 87,000.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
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

// Units: key -> { sql: [insert statements], del: [delete statements] }.
export function buildUnits() {
  const units = new Map();
  const unit = (key, del) => { if (!units.has(key)) units.set(key, { sql: [], del }); return units.get(key).sql; };
  const epDel = (id) => [
    `DELETE FROM episodes WHERE id = ${q(id)};`,
    `DELETE FROM episodes_fts WHERE id = ${q(id)};`,
    `INSERT INTO passages_fts (passages_fts, rowid, text) SELECT 'delete', rowid, text FROM passages WHERE episode_id = ${q(id)};`,
    `DELETE FROM passages WHERE episode_id = ${q(id)};`,
    `DELETE FROM links WHERE episode_id = ${q(id)};`,
    `DELETE FROM predictions WHERE episode_id = ${q(id)};`,
  ];
  const ids = new Set(readdirSync(join(ROOT, 'src/content/posts')).map((f) => f.replace(/\.md$/, '').toLowerCase()));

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
    const out = unit(`ep:${id}`, epDel(id));
    out.push(`INSERT INTO episodes VALUES (${[id, Number(field('episode')) || null, title, date, `${SITE}${path}.html`, audio, audioMeta[audio]?.seconds ?? null, c.kind, guests, companies, (c.topics ?? []).join(', '), c.hook, notes || title, ps.length ? 1 : 0].map(q).join(', ')});`);
    out.push(`INSERT INTO episodes_fts (id, title, guests, companies, hook, notes) VALUES (${[id, title, guests || ' ', companies || ' ', c.hook || ' ', notes || ' '].map(q).join(', ')});`);
    for (const p of ps) out.push(`INSERT INTO passages (episode_id, start, text) VALUES (${q(id)}, ${p.start}, ${q(p.text)});`);
    if (ps.length) out.push(`INSERT INTO passages_fts (rowid, text) SELECT rowid, text FROM passages WHERE episode_id = ${q(id)};`);
  }

  const seen = new Set();
  for (const l of readJson('src/data/links.json')) {
    const id = String(l.episode).toLowerCase();
    if (!ids.has(id) || seen.has(id + l.url)) continue;
    seen.add(id + l.url);
    unit(`ep:${id}`, epDel(id)).push(`INSERT INTO links VALUES (${[id, l.url, l.text, l.domain, l.kind, l.time].map(q).join(', ')});`);
  }
  const pdir = join(ROOT, 'wiki/data/predictions');
  if (existsSync(pdir)) for (const f of readdirSync(pdir).sort()) {
    const r = JSON.parse(readFileSync(join(pdir, f), 'utf8'));
    const id = r.id.toLowerCase();
    for (const p of r.predictions) if (p.approved_status)
      unit(`ep:${id}`, epDel(id)).push(`INSERT INTO predictions VALUES (${[id, p.n, p.by, p.text, p.sec, String(p.about_year), p.topic, p.approved_status, p.evidence, JSON.stringify(p.sources)].map(q).join(', ')});`);
  }

  const topics = unit('topics', ['DELETE FROM topics;']);
  const dir = join(ROOT, 'wiki/data/synth/topic');
  if (existsSync(dir)) for (const f of readdirSync(dir).sort()) {
    const t = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    topics.push(`INSERT INTO topics VALUES (${[t.key, TOPIC_LABELS[t.key] ?? t.key, t.episodes, t.overview.join('\n\n'), t.views.join('\n'), JSON.stringify(t.start_here), `${SITE}/topics/${t.key}.html`].map(q).join(', ')});`);
  }
  const guests = new Map();
  for (const [id, c] of Object.entries(catalog)) for (const g of c.guests ?? []) {
    const name = g.name_he || g.name_en;
    if (!name || !ids.has(id)) continue;
    const e = guests.get(name) ?? { name, en: g.name_en, company: g.company, role: g.role, eps: [] };
    e.eps.push(id); guests.set(name, e);
  }
  const gs = unit('guests', ['DELETE FROM guests;']);
  for (const g of guests.values()) gs.push(`INSERT INTO guests VALUES (${[g.name, g.en && g.en !== g.name ? g.en : null, g.company, g.role, JSON.stringify(g.eps)].map(q).join(', ')});`);
  for (const u of units.values()) u.hash = createHash('sha1').update(u.sql.join('\n')).digest('hex');
  return units;
}

const metaRow = (key, hash) => `INSERT OR REPLACE INTO meta VALUES (${q(key)}, ${q(hash)});`;

function wrangler(args) {
  return execFileSync('npx', ['wrangler', 'd1', 'execute', 'reversim-archive', '--remote', ...args], { cwd: join(ROOT, 'mcp'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function full(units) {
  const out = [];
  for (const [key, u] of units) out.push(...u.sql, metaRow(key, u.hash));
  writeFileSync(join(ROOT, 'mcp/seed.sql'), out.join('\n') + '\n');
  const eps = [...units.keys()].filter((k) => k.startsWith('ep:')).length;
  console.log(`mcp/seed.sql: ${units.size} units (${eps} episodes), ${out.length} statements`);
}

function delta(units) {
  let remote;
  try {
    remote = new Map(JSON.parse(wrangler(['--json', '--command', 'SELECT unit, hash FROM meta']))[0].results.map((r) => [r.unit, r.hash]));
  } catch (e) {
    const msg = String(e.stderr || e.message);
    if (/no such table: meta/.test(msg)) { console.error('The remote database has no meta table. Run `make mcp-full` once.'); process.exit(2); }
    throw e;
  }
  const out = [];
  let changed = 0, removed = 0;
  for (const [key, u] of units) {
    if (remote.get(key) === u.hash) continue;
    out.push(...u.del, ...u.sql, metaRow(key, u.hash)); changed++;
  }
  for (const key of remote.keys()) {
    if (units.has(key)) continue;
    const id = key.slice(3);
    if (key.startsWith('ep:')) out.push(`DELETE FROM episodes WHERE id = ${q(id)};`, `DELETE FROM episodes_fts WHERE id = ${q(id)};`,
      `INSERT INTO passages_fts (passages_fts, rowid, text) SELECT 'delete', rowid, text FROM passages WHERE episode_id = ${q(id)};`,
      `DELETE FROM passages WHERE episode_id = ${q(id)};`, `DELETE FROM links WHERE episode_id = ${q(id)};`, `DELETE FROM predictions WHERE episode_id = ${q(id)};`);
    out.push(`DELETE FROM meta WHERE unit = ${q(key)};`); removed++;
  }
  if (!out.length) { console.log('MCP database: up to date'); return; }
  writeFileSync(join(ROOT, 'mcp/delta.sql'), out.join('\n') + '\n');
  console.log(`MCP database: ${changed} changed, ${removed} removed (${out.length} statements); applying…`);
  wrangler(['--yes', '--file=delta.sql']);
  console.log('MCP database: done');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const units = buildUnits();
  if (process.argv.includes('--delta')) delta(units); else full(units);
}
