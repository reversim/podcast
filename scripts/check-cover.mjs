#!/usr/bin/env node
/**
 * Every episode post must have a cover image (a logo or another image). Stop if one is missing.
 *
 *   node scripts/check-cover.mjs --episode 528 --cover "$COVER_IMAGE"
 *       Before production: the cover is a URL, a local file, or a /images/ path that exists,
 *       or the post of this episode already has a working cover_image.
 *   node scripts/check-cover.mjs
 *       Before publish: every new or changed episode post has a cover_image that exists in public/images/.
 */
import { execSync } from 'child_process';
import { existsSync, readFileSync, readdirSync } from 'fs';
import { resolve, join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const POSTS = join(ROOT, 'src/content/posts');
const args = process.argv.slice(2);
const arg = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };

function coverOf(file) {
  const fm = /^---\n([\s\S]*?)\n---/.exec(readFileSync(file, 'utf8'));
  const m = fm && /^cover_image:\s*(\S+)\s*$/m.exec(fm[1]);
  return m ? m[1].replace(/^["']|["']$/g, '') : null;
}
function webPathOk(p) {
  if (/^https?:\/\//.test(p)) return true;
  return p.startsWith('/') && existsSync(join(ROOT, 'public', p));
}
function fail(msg) {
  console.error(`\n✗ NO COVER IMAGE: ${msg}\n  Every episode needs a logo or another image. Nothing is published.`);
  console.error('  Give one with COVER_IMAGE=/path/to/logo.png (or a URL), or put the file in public/images/ and set cover_image in the post.');
  process.exit(1);
}

const episode = arg('--episode');
if (episode) {
  const cover = arg('--cover');
  if (cover) {
    if (/^https?:\/\//.test(cover) || existsSync(resolve(cover)) || webPathOk(cover)) process.exit(0);
    fail(`COVER_IMAGE "${cover}" does not exist.`);
  }
  const post = readdirSync(POSTS).find((f) => new RegExp(`^\\d{4}-\\d{2}-0*${episode}-`).test(f));
  const c = post && coverOf(join(POSTS, post));
  if (c && webPathOk(c)) process.exit(0);
  fail(`COVER_IMAGE is empty for episode ${episode}.`);
}

const changed = execSync('git status --porcelain -- src/content/posts', { cwd: ROOT, encoding: 'utf8' })
  .split('\n').filter(Boolean).map((l) => l.slice(3).trim()).filter((f) => f.endsWith('.md') && !l_deleted(f));
function l_deleted(f) { return !existsSync(join(ROOT, f)); }
for (const f of changed) {
  const text = readFileSync(join(ROOT, f), 'utf8');
  if (!/^episode:\s*\d+/m.test(text)) continue;
  const c = coverOf(join(ROOT, f));
  if (!c) fail(`${f} has no cover_image.`);
  if (!webPathOk(c)) fail(`${f}: cover_image ${c} does not exist.`);
}
