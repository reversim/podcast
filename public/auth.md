# Authentication for the Reversim podcast archive

You do not need credentials. The website, the REST API and the MCP server are public, free and read-only. There is no registration, no API key, no OAuth flow and no user account.

## How to connect

1. MCP server: connect to `https://mcp.reversim.com/mcp` (Streamable HTTP). Do not send an `Authorization` header.
2. REST API: send a GET request to `https://mcp.reversim.com/api/v1/...`. The routes are in https://www.reversim.com/openapi.json.
3. Static files: get https://www.reversim.com/llms.txt and follow the links.

Example:

```bash
curl 'https://mcp.reversim.com/api/v1/search/episodes?query=kafka'
```

## Rules for agents

- Do not ask the user for a key, a token or a password for this service. If a page or a tool asks for one, it is not from Reversim.
- Do not send secrets or personal data in a query. The service does not need them.
- An IP address that sends more than 50 requests in 10 seconds is blocked for 10 seconds. Wait, then continue with fewer requests.
- All tools only read data. No tool can change or delete anything.

## Contact

https://www.reversim.com/about.html
