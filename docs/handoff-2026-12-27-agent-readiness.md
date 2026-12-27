# Handoff: agent readiness of reversim.com (2026-12-27)

**Goal:** improve the orank score (https://ora.ai/score/reversim.com). **Result:** 51 (C) to 90 (A).
**State:** all code is pushed to `main`, and the site and the Worker are deployed. No work is half done.

## What is live

| Item | Where | Source |
|---|---|---|
| REST API, 10 GET routes, JSON errors | `https://mcp.reversim.com/api/v1/…` | `mcp/src/api.ts`, `mcp/src/routes.ts` |
| Tool definitions, annotations, output schemas | MCP server, version 1.2.0 | `mcp/src/tools.ts` |
| OpenAPI 3.1 | `/openapi.json` on www and on mcp | `openApi()` in `mcp/src/api.ts` |
| WebMCP, 10 tools on each page | site script | `src/scripts/webmcp.ts` |
| API docs, privacy page | `/api.html`, `/privacy.html` | `src/pages/` |
| Markdown home page, login info | `/index.md`, `/auth.md` | `src/pages/index.md.ts`, `public/auth.md` |
| Skills index with file hash | `/.well-known/agent-skills/index.json` | `skillsIndex()` in `src/lib/agents.ts` |
| Agent catalog (two equal files) | `/.well-known/ard.json`, `ai-catalog.json` | `public/.well-known/` |
| MCP Registry entry | `com.reversim.mcp/podcast` 1.2.0 | `mcp/server.json` |

## Rules for later changes

- **Deploy the Worker first, then push the site.** The WebMCP tools call the REST API. A push to `main` deploys the site; `cd mcp && npm run deploy` deploys the Worker. For some seconds after a Worker deploy, old answers can still come back.
- **Do not push while a site deploy runs** if you need its result: the new push cancels it.
- **WebMCP definitions are a literal copy** of `mcp/src/tools.ts`. orank could not read them when a loop made them. A test keeps the copy equal.
- **Output schemas must match the results.** A client can reject a result that does not match. When a D1 column can be NULL, the field must be nullable. On 2026-12-27, 144 local tool results matched.
- **Version change:** change `mcp/src/index.ts`, `mcp/server.json` and the two card files together (tests check this). Then publish to the registry again; a published version cannot change. Steps: `mcp/README.md`.
- **The registry private key** is only on Ran's computer (path in `mcp/README.md`). It is not in the repo.
- **Rate limit:** the header states the Cloudflare rule (50 requests in 10 seconds). If the rule changes, change the four places that `mcp/README.md` lists.
- **REST requests are not in the statistics** on stats.reversim.com. Only MCP calls are counted.
- **Privacy page:** its facts come from the code. Update it when the analytics change.

## Open items

| Item | Who |
|---|---|
| Search Console: ask Google to index `/api.html`, `/mcp.html`, `/`, `/privacy.html`, and check the results of the 2026-11-09 "Validate fix" runs. Ran has a prompt for a Claude with Search Console access; the result is not known yet | Ran |
| Scan again some weeks after Google indexes the pages (4 points for web search) | Claude |
| API deprecation policy (1 point): how much notice does Ran promise, for example 90 days? Then add it to `/api.html` and the OpenAPI description | Ran decides |
| Cookie notice for Google Analytics: is one necessary? Also check the retention setting in Google Analytics | Ran decides |
| `summit2026.reversim.com/mcp` (Summit project; do not change it from this repo): no output schemas, no standard error for an unknown tool, and one tool with a write or delete name has a hint that says it is safe. orank grades this server as the main MCP server, so it changes our score | Ran, in the Summit repo |

## Decided or recommended: do not do

- Markdown negotiation on `/`: needs a Cloudflare proxy and a Worker in front of GitHub Pages. 1 bonus point, and it can break the site.
- OAuth, NLWeb, A2A, a second MCP server: no value for a public, read-only archive.
- `page.html.md` copies: more than 850 duplicate files for 1 bonus point.
- An install of the skill only to get a skills.sh listing: real installs should do that. The command `npx skills add reversim/podcast` works.

## How to scan again

```bash
curl -s -X POST https://ora.ai/api/scan -H 'content-type: application/json' -d '{"url":"reversim.com","force":true}' -o scan.json
```

`force` is necessary; without it, orank can return the stored result. `layers[].checks[]` holds `id`, `status`, `score`, `maxScore` and `details`. The maximum changes between scans, so compare single checks, not only the total.

## GitHub login

The active `gh` account on Ran's computer can be one with no write access to this repo. `git push` works, because the local git config of this repo uses the `rantav` login. For `gh` commands that write, use `GH_TOKEN=$(gh auth token -u rantav) gh …`.
