#!/usr/bin/env node
// Refreshes src/data/summit-wiki-links.json (the fallback copy) from https://summit.reversim.com/wiki/talks.jsonl.
// Run: node scripts/summit-wiki-sync.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const res = await fetch('https://summit.reversim.com/wiki/talks.jsonl');
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const map = {};
for (const line of (await res.text()).split('\n')) {
  if (!line.trim()) continue;
  const t = JSON.parse(line);
  const id = /[?&]v=([\w-]{11})/.exec(t.youtube ?? '')?.[1];
  if (id && t.wiki && t.transcript) map[id] = { wiki: t.wiki, transcript: t.transcript };
}
const out = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'src/data/summit-wiki-links.json');
writeFileSync(out, JSON.stringify(map, null, '\t') + '\n');
console.log(`${Object.keys(map).length} talks → ${out}`);
