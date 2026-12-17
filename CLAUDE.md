# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Reversim Podcast ("רברס עם פלטפורמה") — a Hebrew-language tech podcast website built with Astro. The site hosts 500+ episodes migrated from Blogger, with RSS/podcast feeds, Pagefind search, and Decap CMS for content management. Deployed to GitHub Pages at `www.reversim.com`.

## Commands

```bash
npm install              # Install dependencies
npm run dev              # Local dev server
npm run build            # Production build (includes Pagefind indexing)
npm run preview          # Preview production build locally

make verify              # Full verification: npm test + audit + build-pages + rss-compare
make build-pages         # Build for GitHub Pages (www.reversim.com)
```

Migration/validation scripts (rarely needed):
```bash
npm run migrate:blogger        # Fetch posts from reversim.com
npm run migrate:validate       # Validate post counts match source
npm run migrate:audit          # Sample audit of migration quality
npm run rss:compare            # Compare source RSS vs generated feeds
```

Unit tests use Vitest (`npm test`). `make verify` is the full validation suite. `make validate` compares with the old Blogger sitemap, which is gone since the move to GitHub Pages, so it is not part of `verify`.

## Architecture

**Framework:** Astro 7 (static site generator), TypeScript, no backend/database.

**Content:** Markdown files with YAML frontmatter in `src/content/posts/`. Schema defined in `src/content/config.ts` using Zod. Posts have optional fields: `episode`, `audio_url`, `tags`, `cover_image`, `summary`, `draft`. Most post bodies contain raw HTML (migrated from Blogger).

**Routing:** File-based in `src/pages/`. Dynamic routes: `[year]/[month]/[slug].astro` for posts, `page/[page].astro` for pagination. Feed generators: `rss.xml.ts`, `podcast.xml.ts` (iTunes), `atom.xml.ts`.

**Key modules:**
- `src/lib/posts.ts` — post collection queries and sorting
- `src/lib/urls.ts` — base URL helper
- `src/components/` — Astro components (BaseLayout, PostCard, Pagination, SubscribeButtons, etc.)
- `scripts/` — Node.js migration and validation scripts

**CMS:** Decap CMS (formerly Netlify CMS) configured at `public/admin/config.yml`, accessible at `/admin`.

**Search:** Pagefind — indexes at build time, runs client-side.

**Deployment:** GitHub Actions (`.github/workflows/deploy.yml`) builds and deploys to GitHub Pages on push to main. Custom domain `www.reversim.com` configured via `public/CNAME`.

## Content Conventions

- All user-facing content is in **Hebrew (RTL)**
- Episode posts follow the naming pattern: `YYYY-MM-NNN-slug.md` (NNN = episode number)
- The site serves three feed formats: RSS, Atom, and iTunes podcast XML
- Images go in `public/images/`; Blogger-migrated images are in `public/images/blogger/`

## New episode

`make produce EPISODE=… TITLE=… SLUG=… COVER_IMAGE=…` does everything: audio, transcript, post, upload (R2 and S3), catalog, wiki entry and overview pages, MCP database (`make mcp-update` sends only the changes), then commit and push (`make publish`), which deploys the site. **A cover image (the logo of the guest company, or another image) is required: `make produce` stops without `COVER_IMAGE`, and `make publish` refuses a post with no `cover_image` (`scripts/check-cover.mjs`).** A failed step shows a warning and the next steps still run; run the same command again. `make mcp-full` reloads the whole MCP database (near the free daily write limit); use it only when `mcp/schema.sql` changes.

## LLM wiki

All wiki text is machine-made and carries a notice. Raw sources (`src/content/posts/`, `transcripts/`) never change.
- Data: `wiki/data/episodes/*.json` (one per episode), `wiki/data/synth/{topic,series,year}/*.json` (overviews written by Claude), `wiki/data/series.json`, `wiki/data/predictions/*.json`, `wiki/data/log.jsonl`.
- Pages: `/wiki.html` (index), `/wiki/episodes|years|series|guests|companies/…`, `/wiki/predictions.html`; each has a `.md` copy. `/episodes.jsonl` and `/summit-links.json` are stable data contracts.
- Rules: names of people only from metadata; `scripts/wiki-audit.py --fix` removes names not found in the source; use a cheap model (Flash or Flash-Lite, never Pro) for bulk Gemini work.
- New episode: `make produce` runs `make wiki-new`: the episode entry (about 1 cent), then `wiki-synth.py update` brings every topic, year and series page that gained episodes up to date (Gemini Flash, same checks as `put`; a new year gets a new page). `make wiki-weekly` also lists out-of-date pages and predictions that wait for a human.
- Larger rewrites of a synthesis page: `scripts/wiki-synth.py brief/put` (written by Claude).
- Predictions: Claude proposes a status with evidence (`docs/predictions-review.md`); a status is public only after Ran runs `scripts/wiki-predictions.py approve`.
- Summit: `python3 scripts/summit-join.py` links "Summit 20xx" posts to the Summit talks (`docs/summit-links.md`). Do not change the summit repo.
