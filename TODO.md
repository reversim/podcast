# Open tasks, decisions and ideas

Claude keeps this list. Claude shows the open items at the end of each work session until the list is empty.
Last update: 2026-12-27.

## Decisions for Ran

### Agent readiness, orank scan (2026-12-27, score 51 before, 90 after five rounds; details in `docs/handoff-2026-12-27-agent-readiness.md`)

Done 2026-12-27 (Worker deployed, site pushed): REST API and `/openapi.json`, JSON errors, MCP annotations and output schemas, WebMCP, agent skills index, `/index.md`, `/auth.md`, `/api.html`, "When to use this" in llms.txt, "Reversim" in the home page title, `/.well-known/ard.json`, `RateLimit-Policy` header, `AGENTS.md`, MCP Registry entry `com.reversim.mcp/podcast` 1.2.0.

| # | Item | Who |
|---|------|-----|
| R3 | Markdown negotiation (`Accept: text/markdown` on `/`): GitHub Pages cannot do it. It needs the Cloudflare proxy and a Worker in front of www.reversim.com. Claude recommends no: 1 bonus point, and a new part that can break the site | Ran |
| R4 | Search rank for the API and MCP pages (4 points): search engines must index them first. Scan again in some weeks | Claude |
| R5 | orank also grades `summit2026.reversim.com/mcp` (Summit project, not this repo): no output schemas, an unknown tool gives no error code, and 1 tool with a write name has a hint that says it is safe | Ran, in the Summit repo |
| R6 | API deprecation policy: Ran decides the promise (for example 90 days of notice). Privacy page: live at `/privacy.html` (2026-12-27); Ran can check the retention setting in Google Analytics and if a cookie notice is necessary | Ran |
| R7 | skills.sh: `npx skills add reversim/podcast` works and is on `/mcp.html`. The listing should come from real installs; Claude did not install it to make a listing | none |

### Status (2026-12-06)

- Done and live: agent skill, llms.txt Summit section, summit-talks links (2013 to 2015 added), links catalog, 458 transcripts (gemini-3.8-flash) with the machine-transcript notice, 526 wiki entries (Haiku, audited: 0 unverified names), `/wiki.html` with one page and one `.md` copy per episode, `/episodes.jsonl`.
- Closed: the 28 failed transcripts stay without a transcript. The one retry hung and Ran said not to try again (2026-12-06).
- Done 2026-12-06: Explore page; synthesis pages (14 topics, 5 series, 18 years); guest and company pages with Summit talks; predictions page (`/wiki/predictions.html`); Summit join (272 audio posts linked, `/summit-links.json`, 3 posts without a match in `docs/summit-join-report.md`); weekly routine (`make wiki-new` inside `make produce`, `make wiki-weekly`); 5 new MCP tools (list_topics, get_topic, get_guest, search_links, get_predictions), live at mcp.reversim.com.
- Note: Ran removed `CLOUDFLARE_API_TOKEN` from `.env` (2026-12-09). Wrangler and `make mcp-update` use the wrangler login (Ran's Cloudflare account).
- Done 2026-12-07: Ran approved all 24 proposed statuses; 14 predictions stay "unknown" (not public).
- Done: social post prompt for Claude CoWork given to Ran in chat (not in the repo).
- Decided by Ran (2026-12-06): episodes 412 and 413 stay as they are (their audio files were a mistake; the wiki entries use the show notes only). `post-production.mjs` uses `gemini-3.8-flash`. MCP update: Ran thinks `.env` has the credentials; the `.env` token is `CLOUDFLARE_API_TOKEN`, and an earlier note says the update needs `env -u CLOUDFLARE_API_TOKEN` with Ran's wrangler login. Claude tests this when the new MCP tools are ready.
- Decided by Ran (2026-12-06): `scripts/start-here.mjs` also uses `gemini-3.8-flash` now.

Plan for "agent and analytics capabilities, same as Summit" (2026-12-06). Phases 1 to 4 are partly built: see "Status" below. Costs use the Summit facts: Flash-Lite Batch transcription $10.74 for 259 hours = $0.042 per hour; wiki $1.76 for 629 talks.
Data here: 826 posts with audio; 724 files have a measured length = 473 hours (about 100 audio URLs are dead, see Declined 2026-11-14); 300 "Summit 20xx" posts (85 embed YouTube); 37 Carburetor posts.
Note: Ran declined the transcript backfill on 2026-11-13. This new request replaces that decision. Claude lists it again for a clear yes.

| # | Item | Value | Cost (Gemini + work) | Depends on | Claude recommends |
|---|------|-------|----------------------|------------|-------------------|
| D1 | A1: Transcripts for ~510 old episodes, Batch API, 10-minute parts (`scripts/transcribe-batch.py`). Summit audio posts excluded. **Pilot result 2026-12-06:** Flash-Lite loops on whole files; in 10-minute parts it has no loops but writes English terms in Hebrew letters, wrong speaker names, and 1 part in 6 still loops (523). `gemini-3.8-flash` in 10-minute parts: no loops, correct English terms and names, 153 paragraphs against 161 from Pro. | High. Unlocks D2 to D5 | Flash-Lite about $9 (bad quality). **gemini-3.8-flash about $32** (354 h at $0.083 per hour: Batch price $0.375 in / $1.875 out per 1M tokens, from OpenRouter, to confirm on Google's page; plus about $3 for 40 episodes of unknown length). The price doubles on 2027-01-01, so run before 2026-12-31. Pilot spend so far: $0.54 | Ran approves the spend | Flash 3.8. First one more check on Erlang 2009 (worst audio, about $0.07), then the full run in 3 batches |
| D0 | Pilot: 5 episodes (2 old, 2 middle, 1 new; different audio quality) with Flash-Lite Batch and with the current Pro script | Shows quality and real cost before the big spend | About $3 (Pro for 5 episodes) + $0.2 | none | Yes, first. Ran compares both transcripts |
| D2 | A2: Report of missing, dead and low-quality audio. No made-up transcripts | Honest coverage | $0, half a day | D1 | Yes |
| D3 | B1/B2/B5: wiki data per episode (`wiki/data/episodes/<id>.json`), episode wiki section, topic pages extended (14 URLs stay), series pages (Bumpers, Carburetor, Final Class, April 1, Summit audio), year pages, technologies index, `episodes.jsonl`, `log.md`, schema section in CLAUDE.md | High: same product as Summit wiki | About $3 to $6 for ~830 episodes (Summit: $0.003 per talk; longer input here) + topic and year synthesis about $1. Work: 2 to 3 days | D1 for key points with seconds. Without D1 it works from show notes only | Yes. Start with show-notes-only data for all episodes, add transcript key points when D1 lands |
| D4 | B3: Links and recommendations catalog (parse show notes, no LLM for parsing; 🔥/💩 rating; who recommended) | High for "which repo did Alon recommend". Only 3 posts use the 🔥/💩 marks, so ratings are rare | $0 to $0.5 (LLM only to attribute the recommender in Bumpers). Work: 1 day | none | Yes |
| D5 | B4: Predictions ledger (Carburetor #202, #288, #384, #432, #452, #489 and more) and April 1 jokes | Medium to high, good content | About $0.5 (extract) + status proposals. Ran approves each status. Work: 1 day + Ran review time | D1 helps (the prediction episodes need a transcript) | Yes, only the prediction episodes first (about 10 transcripts, $0.5) |
| D6 | B/guests: guest and company pages (one page each, now only index pages) | Medium. SEO and the summit link | $0 (data in catalog.json). Work: 1 day | D3 | Yes, with D3 |
| D7 | C: Agent skill at `/skills/podcast/SKILL.md`, link from llms.txt and /mcp.html, points to the summit skill | High, cheap | $0, half a day | D3 for wiki URLs; can ship a first version now | Yes. First version in phase 1 |
| D8 | D: Explore page (Hebrew RTL), 6 groups of real examples, inline SVG charts with data tables, dark and light | High for reach | $0, 1.5 days. Every number is checked | D3, D4, D5, D1 for search examples | Yes, last |
| D9 | D6: combined chart with summit (AI share per year, podcast and summit) | Medium, nice | $0, half a day | D3, summit talks.jsonl | Yes, with D8 |
| D10 | E1: new MCP tools (list_topics, get_topic, get_guest, search_links, get_predictions) | Medium. The MCP already works | $0. Work: 1 day. Free-plan D1 limits need a check (more tables) | D3, D4, D5 | Yes, after D8 |
| D11 | E2: `search_summit_talks` in the same MCP | Low to medium. The summit skill already covers it | $0. Work: half a day. Uses more Worker CPU and D1 rows | D10 | No for now. Link to the summit skill and MCP instead |
| D12 | F1/F2: summit-talks page: transcript and wiki links from talks.jsonl (build-time fetch + copy in `src/data`); add 2013, 2014, 2015 | High, cheap | $0, half a day | none | Yes, phase 1 |
| D13 | F3: link 300 Summit audio posts to summit transcript and wiki (YouTube id first, then year and title; report of no-match posts; no guessing) | Medium | $0, 1 day | D12 | Yes |
| D14 | F4: guest and summit speaker matching; "הרצאות ב-Reversim Summit" on guest pages; uncertain matches to Ran | Medium | $0, 1 day | D6 | Yes. Only exact matches are automatic |
| D15 | F5: `/summit-links.json` (documented, stable) | Low now, good for the summit "Also on the podcast" | $0, 2 hours | D13, D14 | Yes |
| D16 | F6: llms.txt "Related: Reversim Summit" | Small | $0, 15 minutes | none | Yes, phase 1 |
| D17 | B6: weekly routine: new episode enters wiki in `make produce` (one LLM call); monthly topic synthesis; `log.md` | Needed to keep all this alive | About $0.01 per episode. Work: half a day | D3 | Yes |

Spend gate: Claude asks Ran again before any Gemini run above $3. Total estimate: about $40 (D1 $32 with Flash 3.8, D3 $5, D5 $0.5, rest small). Summit audio posts are not transcribed; D13 links them to the summit transcripts.
Answers (Ran, 2026-12-06): (1) yes, depending on cost; (2) pilot approved; (3) new `/wiki/` section; (4) Claude decides: one language, Hebrew, for the wiki pages and their `.md` copies (the episodes are Hebrew; one LLM pass, no double cost). The skill and llms.txt stay English.
Old questions: (1) OK to replace the 2026-11-13 decline? (2) Flash-Lite quality for Hebrew with English terms: Ran decides after D0. (3) Where does the wiki live: new `/wiki/` section (Claude recommends, like Summit) or inside the existing episode pages? (4) Is the wiki UI Hebrew with an English Markdown copy for agents, or Hebrew in both?


## Tasks for Claude (after the decisions)

| # | Item | Depends on |
|---|------|------------|
| T1 | Phase 1, no Gemini: D7 first skill, D12, D16, summit-talks links, 2013 to 2015 playlists. Commit, push, check live | none |
| T2 | Phase 2: D0 pilot, show Ran quality and cost | Ran: D0 yes |
| T3 | Phase 3: D1 batch transcripts, D2 report | Ran: D1 yes after T2 |
| T4 | Phase 4: D3 wiki data and pages, D4 links catalog, D6 guest and company pages, D17 routine | Ran: D3 |
| T5 | Phase 5: D5 predictions (Ran approves statuses) | T3 |
| T6 | Phase 6: D13, D14, D15 summit joins and reports | T4, T1 |
| T7 | Phase 7: D8, D9 Explore page, D10 MCP tools | T4, T5 |
## Reminders with dates

- Sign-off line (2026-11-26): `assets/signoff.wav` is text A in a Gemini computer voice (Charon). The pipeline mixes it over the outro music from episode 525. Ran can replace the file with an own recording at any time. No file = no sign-off.
- YouTube playlist `PLPrpPQF5fJrM` (checked 2026-11-18): 72 of 824 episodes are uploaded (523 down to 450), all public. The RSS import continues. Check later that new uploads are public too.
- Amazon Music numbers: the first values are 0 (listed 2026-11-15). When real numbers come, check that `followers` is the full count and that the cookies still work (lifetime not known).

## Audit findings (2026-11-15), not started

Directories:
- Deezer: listed 2026-11-15 (`https://www.deezer.com/show/1003759371`). Amazon Music: listed 2026-11-15 (`https://music.amazon.com/podcasts/c8ba795c-011b-4aba-9438-c838216078c5`).
- General directories: Ran said "that's enough" on 2026-11-16 (no TuneIn, fyyd, gpodder, Podchaser, Listen Notes). YouTube: playlist `https://www.youtube.com/playlist?list=PLPrpPQF5fJrM` in the channel `@reversim-podcast` (chosen 2026-11-17). The first playlist `PLGEjVtVqTmNs` in the Summit channel (64 videos) is not used; Ran can delete it.
- Israeli directories (checked 2026-11-16). Listed: podcastim.org.il, israeltips.net, webmaster.org.il (links to `http://www.reversim.com/`), pod-il.co.il. Not listed: פודקאסט.ישראל (the site with the Hebrew domain), `lirantal/awesome-opensource-israel` on GitHub (section Podcasts), the Geektime article of company podcasts. Ran decides which to request.
- Podcast Republic is stale (stops at episode 513).

Reach:
- Email newsletter for each episode.
- LinkedIn page for the podcast.
- Hebrew Wikipedia article and Wikidata item.

## Ideas (not started)

- Chapter images in the Podcasting 2.0 chapters file.
- A page for each guest and each company (now there is one index page for each).

## Done

- Episode 525 published (2026-12-08): "כנס רברסים 2026, MCP ו-LLM Wiki" (Ran and Ori, no guest), cold open 2 clips 20 s, -16.1 LUFS, true peak -1.6 dBFS, MP3 `reversim525-summit_2026_and_mcp_v2.mp3` on R2 and S3, wiki entry. The first upload (`…_mcp.mp3`, no cold open, wrong ID3 title) stays on R2 and S3 and nothing links to it. Gemini wrote "2024" for the year 4 times in the transcript; corrected to 2026 (Ran confirmed 2026-12-09). Remade 2026-12-09 as `…_v3.mp3` with the new outro (music under the last words and the sign-off, then 5 s of music and a fade) and the RS26 cover in the MP3; v2 stays on R2 and S3, nothing links to it.
- Network fixes (2026-12-08): on this network the Gemini upload service stops after 128 KB. `post-production.mjs` now sends a 32 kbps copy inline when the upload fails; `build-wiki.py submit` sends up to 20 requests inline (no file upload). New option `--audio-version v2` gives a replaced MP3 a new name.

- Dependency updates (2026-11-26, D8): `astro` 6.4.8 → 7.4.13, `sharp` 0.34.5 → 0.35.5, new `@astrojs/markdown-remark`. `npm audit`: 0 issues. `astro.config.mjs`: `compressHTML: true` (the Astro 7 default removes spaces between menu links) and `markdown.processor: unified(...)`. Check: all 2,058 output files equal to the Astro 6 build except white space; screenshots of 10 pages at 1280 and 390 px are equal; search works. `make verify` no longer runs `validate` (the Blogger sitemap is gone).

- Pipeline guards (2026-11-26): (1) the episode-number guard stops the run when another post has the same number, or when the number is not the last number + 1; (2) the quality gate measures the final MP3 before the upload (-17 to -15 LUFS, true peak ≤ -1 dBFS, 10 to 150 min, ID3 title and artist, 44.1 kHz, cover). `--skip-checks` continues after a failure. Tested: 523 and 526 stop, 525 passes; the first render of 524 (-17.3 LUFS) fails, the final 524 passes.
- Dependency fixes (2026-11-26): `npm audit fix` in the site package (17 → 2 issues). The `mcp` and `analytics/worker` packages have 0 issues. The build passes (1,591 pages, 826 feed items, 826 share images, 14 topic pages).

- Reach items from the audit (2026-11-18): large share image for each episode (`/share/<post id>.jpg`, 1200 x 630, `summary_large_image`); topic pages (`/topics/<topic>.html`, 14 topics from the catalog, in the sitemap); share buttons on the episode page (X, LinkedIn, Facebook, WhatsApp, copy link with the `#t=` position); guide for guests (`/share-guide.html`). `make produce` now runs `scripts/catalog.mjs`, so a new episode gets its guest and topic links.
- One-week CPU check of the analytics Worker (2026-11-24): good. 7 days to 2026-11-24: 53,015 requests, 0 errors, 0 `exceededCpu`; CPU p50 1.3 ms, p99 7.4 ms, p99.9 12.2 ms for successful requests (free-plan limit 10 ms). Source: Cloudflare GraphQL `workersInvocationsAdaptive`, script `reversim-analytics`.
- Episode 524 published (2026-11-24): "מהירות מסדי נתונים ב-scale עם זוהר מ-Aerospike", cold open 19.6 s, -16.2 LUFS, true peak -1.6 dBFS, MP3 on R2 and S3.
- Pipeline corrections found in the 524 production (2026-11-24): (1) each track gets a fixed gain to -24 LUFS before its patch (`VOICE.PATCH_INPUT_LUFS`), so the patch compressors do the same work at each recording gain; (2) LAME at 128 kbps CBR decreases the level by 0.45 dB on each encode, so `MP3_SCALE_FIX` cancels it (without it 524 was -17.1 LUFS); (3) the cold open step uses the saved clips again when the audio is made again.
- Clipped-peak repair (2026-11-24): Ran selected "Repair" from samples. `VOICE.DECLIP` in `scripts/post-production.mjs` rebuilds cut peaks before the patch, only for a track that clips. The mix step takes about 6.5 minutes with it (50-minute episode, three clipped tracks). Applies from episode 524.
- Voice filter (2026-11-24): Ran selected option E ("Radio, vivid") for his voice from six samples; Ori keeps the patch. The settings are in `assets/patches/voices.json` (low cut 80 Hz, bass, presence, air, exciter, light compressor after the patch). Applies from episode 524.
- MP3 format (2026-11-18): new episodes are 128 kbps constant bit rate, with ID3 tags (Hebrew title, show name, episode number, year) and the episode cover in the file (`COVER_IMAGE`; the show cover when there is none). Old episodes are not changed.
- Episode 523 published (2026-11-18): cold open with two quotes of the guest (offset 20.4 s), OpenSearch logo, MP3 on R2 and S3. Cold open fault corrected in the script: the model answer in a list was dropped, and fast speech gave too few pauses for a clean cut. Note: `CLOUDFLARE_API_TOKEN` is locked to an IP address, so Claude cannot purge the CDN cache; a replaced MP3 can stay cached for up to 4 hours. For 523 the MP3 has a new name for this reason (`…_v2.mp3`). When an MP3 is replaced, give it a new name. `make mcp-update` must run without `CLOUDFLARE_API_TOKEN` in the environment (`make mcp-update`).
- Production routine (2026-11-18): Hebrew blog title (`523: <Hebrew title>`; an English `TITLE` is translated, the slug stays English), Word notes (`NOTES=file.docx`), speaker balance (each speaker gets the same level, measured while that speaker talks), true-peak limiter (final peak below -1 dBFS).
- Sound quality (2026-11-17): the production script used the raw GarageBand tracks with no track effects and an aggressive normalizer. Now `scripts/post-production.mjs` reads the GarageBand patches in `assets/patches/` (`Ran.patch`, `Ori.patch`, `default.patch` for guests; EQ and compressors) and applies them to each track, then sets the speech to -16 LUFS with a fixed gain. To change a sound: save the patch in GarageBand and replace the file. Not reproduced: reverb sends, exact de-esser values. Episode 522 was made again and replaced on R2 and S3 (same timeline, no welcome line, no cold open). The old file is at `~/Downloads/reversim522-published-before-2026-11-17.mp3`. No raw tracks exist for episodes before 522.
- YouTube numbers (2026-11-17): the analytics Worker reads the playlist each day with the YouTube Data API (`analytics/worker/src/youtube.ts`, secret `YOUTUBE_API_KEY`). It stores `views_total`, `videos_public` and `videos_private` for platform `youtube`. Note: `wrangler` fails when `CLOUDFLARE_API_TOKEN` from `.env` is in the environment (IP limit); use `env -u CLOUDFLARE_API_TOKEN npx wrangler ...`.
- YouTube link (2026-11-16): the playlist is in `SHOW_LINKS.youtube`, the footer and `sameAs`.
- List page descriptions (2026-11-16): year, month and "page N" pages get a description with the count and the first titles (`listDescription` in `src/lib/episode.ts`); about, archive and episodes have their own text. No built page has the generic description.
- Deezer fan count (2026-11-16): the analytics Worker stores the public fan count each day as `('deezer', 'followers')` (`analytics/worker/src/deezer.ts`). Deezer has no API for stream counts.
- Amazon Music numbers (2026-11-16): the analytics Worker pulls starts, plays, listeners and followers each day from the internal API of podcasters.amazon.com (`analytics/worker/src/amazon.ts`, secret `AMAZON_COOKIE`, README section "Amazon Music"). The dashboard shows them in the platform section.
- Feed size (2026-11-16): the podcast feed is 3.1 MB (was 12 MB). Show notes in the feed stop at 4,000 characters (the Apple limit) with a link to the full notes; 227 episodes changed. All 824 episodes stay in the feed. `rss.xml` (42 MB) and `atom.xml` (35 MB) are the blog feeds and are not changed.
- Dead external links in old show notes (2026-11-15): 1,331 links now point to a Wayback Machine copy near the episode date, 6 images too. 151 links with no archived copy were removed (the text stays). 376 posts changed. Not changed: 41 twitter.com links (cannot be checked), about 80 links where two clients disagree, 17 links with a failed archive lookup or Libsyn audio.
- Home page load (2026-11-15): cards and the home hero use small WebP copies of the cover images (`/thumbs/<id>.webp`, made at build time), the font stylesheet does not block the first paint, the search script is deferred.
- Episode art (2026-11-15): the build makes a 1400x1400 JPEG for each episode with a local cover image (`/episode-art/<id>.jpg`: hero image on a card, blurred background, episode number, logo watermark). The feed has `itunes:image` on each of these episodes. No manual step: a new episode gets its art from `cover_image` at the next build.
- Deezer link on the site; standard RSS `<image>` tag in the feed (2026-11-15).
- Old episodes accessibility (2026-11-15): a build plugin (`src/lib/rehypeA11y.mjs`) gives each image without alt a generic alt from the post title, gives each iframe a title, and removes links with no content. 76 dead Libsyn player embeds are removed from the posts. Note: after a change to this plugin, delete `node_modules/.astro/data-store.json` before a local build (the content cache does not see plugin changes).
- Feed title is now "רברס עם פלטפורמה (Reversim)" (2026-11-15).
- Bare domain redirect (2026-11-15): the Cloudflare redirect rule "reversim.com to www.reversim.com" now covers all paths and keeps the query string. Before, only `/` had a redirect and other paths returned error 522.
- Feed tags (2026-11-15): `atom:link rel=self`, `podcast:guid`, `podcast:locked`, `podcast:medium`, `itunes:type`, `podcast:person` (hosts and guests), `itunes:episodeType`. Subscribe button colours now pass WCAG AA contrast.
- Agent access (2026-11-15): `/llms.txt`, `/llms-full.txt`, a `.md` copy of each episode, `Content-Signal` in `robots.txt`, `/.well-known/` files (MCP server card at two paths, `tdmrep.json`, `poppy.json`), MCP server card on the Worker, link to `/mcp.html` in the top navigation.
- Broken links corrected (2026-11-15): 491 image references in 457 old posts, 15 old Blogger search links (the site search now reads `?q=`), 9 Summit year links.
- Weekly stats email arrived (2026-11-15). The top number tiles are smaller for mobile.
- Rate limit for `mcp.reversim.com` (2026-11-14): Cloudflare rate limiting rule, 50 requests in 10 seconds for each IP address, block for 10 seconds. Made through the API with the token `reversim-setup`. Tested: 54 of 300 fast requests passed, 246 got HTTP 429.
- Stats page shows MCP access (2026-11-14): section "AI assistants (MCP)" on stats.reversim.com. The MCP Worker writes to table `mcp_hits` in the analytics database.
- Home page: the episode count is removed from the hero text.
- `make produce` now updates the MCP server at the end (`make mcp-update`).
- MCP server live at `https://mcp.reversim.com/mcp` (2026-11-14), with a usage page at `/mcp.html`. After each new episode: `node scripts/mcp-export.mjs && (cd mcp && npm run seed:remote)`.
- Opening preview from the real pipeline: Ran said LGTM (2026-11-14).
- Dead audio URLs (2026-12-09): of 99, 36 episodes from 2009 restored from archive.org; 34 are the same bytes as the copies in the S3 zip `reversim_1-121.zip`, and 10.3 and 27 were taken from the zip (originals), 394 and Summit 2018 Tomer Shay copied in R2 from files with other names, 59 Summit 2017 talks: audio removed from the posts (the YouTube video stays; Moshe Eshel's talk works and stays). 385 (Bumpers 65): the post linked to another podcast; now `reversim385-bumpers65.mp3` from R2. 434 (parenting) restored from an ArchiveTeam copy of the libsyn file in the Wayback Machine (2022). Still missing: 420 (Bumpers 76): not on R2, S3 (never uploaded), libsyn (account closed, 404), archive.org or the Wayback Machine (in 2022 m2.reversim.com sent it to libsyn, which was not archived). Ran has no copy.
- Pushed 2026-11-14: site redesign, feed tags, transcripts 512-522, cold open, welcome line.
- Guest and company lists: Ran checked them (2026-11-14).
- Home page: "לכל הפרקים" without the number.
- Double "ברוכים הבאים": Ran said OK.
- Welcome line: Kore voice chosen 2026-11-14. File `assets/welcome.wav`, copy in Google Drive `reversim/sound/welcome-voice-kore.wav`. The pipeline uses the file; it does not generate the voice again.
- Cold open: shorter (maximum 2 quotes, 20 s) with a sentence check. Ran: "much better" (2026-11-14).

## Declined

- Guest voice filter and bleed expander (2026-11-24): Ran selected "Current" for guests. For the expander Ran heard no difference and let Claude decide; decision: no expander (it removes a signal 31 dB below the mix, and it can cut the start of quiet words).

- The other items of the 2026-11-15 distribution audit (Ran, 2026-11-18: "stop, that's enough"): the Israeli directory requests, Podcast Republic, email newsletter, LinkedIn page, Wikipedia and Wikidata.

- Noise reduction and patch reverb in the audio chain (2026-11-18, Ran let Claude decide; decision: add neither). Measurements: the quietest moments of 523 are 41 to 51 dB below the speech level, the same as the GarageBand export of 522, so a noise filter gives no audible gain and can add artifacts. The decay after speech in the GarageBand export of 522 and in our mix is equal within 0.5 dB at 50 to 300 ms, so the reverb sends of the patches add no measurable reverb. Examine again only if a recording has audible hiss or hum.

- Social clips (2026-11-14: "don't like it, get rid of it"). The script is deleted.

- Transcript backfill for old episodes (2026-11-13: "Do not backfill transcripts").
- WhatsApp channel, YouTube RSS ingestion, Geektime vote, promo swaps (2026-11-13: "not now").
