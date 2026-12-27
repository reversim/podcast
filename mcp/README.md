# Reversim MCP server

A public, read-only [MCP](https://modelcontextprotocol.io) server over the episode archive: show notes, guests, topics and transcripts.
It lets an AI assistant search what was said in the podcast and link to the exact minute.

- Runtime: one Cloudflare Worker and one D1 database (SQLite full-text search with trigram tokens). Both fit the free plan.
- Endpoint: `POST /mcp` (Streamable HTTP, JSON responses, no sessions, no login).
- Tools: `search_episodes`, `search_transcripts`, `get_episode`, `get_transcript`, `list_recent_episodes`, `list_topics`, `get_topic`, `get_guest`, `search_links`, `get_predictions`.
  The new tables (topics, guests, links, predictions) add about 11,800 rows to the seed (no full-text index).

## REST API

The same tools are a REST API: `GET /api/v1/…` (`src/api.ts`, one route for each tool). `src/tools.ts` holds the tool definitions.
`/openapi.json` (on this Worker and on www.reversim.com) and `https://www.reversim.com/api.html` are made from these definitions.
The in-page WebMCP tools of the site (`src/scripts/webmcp.ts`) are a written copy, because scanners read them from the source. A test keeps the copy equal.
Errors are JSON: `{ "error": { "code", "message", "hint", "docs" } }`. The access count does not include REST requests.

When a tool result changes, change its `outputSchema` too: a client can reject a result that does not match.
When the version in `src/index.ts` changes, change `server.json` and the two card files in `public/.well-known/` (a test checks this).

## Local test

```bash
node scripts/mcp-export.mjs        # from the repo root: writes mcp/seed.sql
cd mcp && npm install
npm run seed:local
npm run dev -- --port 8799
curl -s -X POST localhost:8799/mcp -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_transcripts","arguments":{"query":"Vendor Lock-in"}}}'
```

## Deploy

Live at `https://mcp.reversim.com/mcp` since 2026-11-14 (D1 database `reversim-archive`). Deploy a code change with `npm run deploy`.

The free plan limit of 100,000 Worker requests each day is for the full account, and the audio Worker uses the same limit. Keep a Cloudflare rate-limit rule on `mcp.reversim.com`.

After each new episode: `make produce` runs `make mcp-update`, which sends only the changed units (table `meta` keeps a hash of each episode, `topics` and `guests`). `make mcp-full` drops and fills all tables (about 87,000 rows written, near the free daily limit of 100,000); use it only when `schema.sql` changes.

## Use it

Claude Code: `claude mcp add --transport http reversim https://mcp.reversim.com/mcp`

## Access count

Each `initialize` request and each tool call adds to table `mcp_hits` in the analytics database (`reversim-analytics`, binding `STATS`).
The hourly cron of the analytics Worker builds `mcp_daily`, and stats.reversim.com shows it in the section "AI assistants (MCP)".
A client is a salted hash of the IP address and the user agent. The salt is the secret `HASH_SALT` of this Worker. Without the secret, the Worker counts nothing.

## Rate limit

A Cloudflare rate limiting rule on the zone blocks an IP address for 10 seconds after 50 requests in 10 seconds to `mcp.reversim.com`.
The rule is in the dashboard (Security, WAF, Rate limiting rules). A limit in the Worker code is not reliable, because each Worker instance counts separately.
The Worker sends this limit in the `RateLimit-Policy` header. When the rule changes, change `RATE_LIMIT` in `src/index.ts`, `src/api.ts`, `api.astro` and `public/auth.md` too.

## MCP Registry

`server.json` is the entry for the official registry (https://registry.modelcontextprotocol.io), with the name `com.reversim/podcast`.
The name needs proof of the domain: a TXT record on `reversim.com` (the apex, not a subdomain). Keep `key.pem` out of the repo.

```bash
brew install mcp-publisher openssl@3
SSL="$(brew --prefix openssl@3)/bin/openssl"
$SSL genpkey -algorithm Ed25519 -out ~/reversim-mcp-key.pem
echo "v=MCPv1; k=ed25519; p=$($SSL pkey -in ~/reversim-mcp-key.pem -pubout -outform DER | tail -c 32 | base64)"   # the TXT value
# Add the TXT record in Cloudflare (name: @), wait some minutes, then:
cd mcp
MCP_PRIVATE_KEY="$($SSL pkey -in ~/reversim-mcp-key.pem -noout -text | sed -n '/priv:/,/pub:/p' | sed '1d;$d' | tr -d ' :\n')" mcp-publisher login dns --domain reversim.com
mcp-publisher publish
```

Publish again after each version change.
