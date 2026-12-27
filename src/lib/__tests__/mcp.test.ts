import { describe, it, expect, vi } from 'vitest';
import { ftsQuery, handleRpc } from '../../../mcp/src/index';
import { handleApi, openApi } from '../../../mcp/src/api';
import { apiUrl, ROUTES } from '../../../mcp/src/routes';
import { TOOLS, ToolError } from '../../../mcp/src/tools';
// @ts-expect-error plain .mjs script without types
import { toPassages } from '../../../scripts/mcp-export.mjs';

describe('MCP server', () => {
	it('builds a safe FTS query', () => {
		expect(ftsQuery('Vendor Lock-in')).toBe('"Vendor" AND "Lock-in"');
		expect(ftsQuery('מוח ארגוני של AI')).toBe('"מוח" AND "ארגוני"');
		expect(ftsQuery('a" OR (x) *')).toBeNull();
		expect(ftsQuery('kafka" OR "1')).toBe('"kafka"');
	});
	it('answers the handshake and the tool list with no database', async () => {
		const env = {} as never;
		const init = (await handleRpc(env, { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} })) as { result: { capabilities: unknown } };
		expect(init.result.capabilities).toEqual({ tools: {} });
		const list = (await handleRpc(env, { jsonrpc: '2.0', id: 2, method: 'tools/list' })) as { result: { tools: { name: string }[] } };
		expect(list.result.tools.map((t) => t.name)).toContain('search_transcripts');
		expect(await handleRpc(env, { jsonrpc: '2.0', method: 'notifications/initialized' })).toBeNull();
		const bad = (await handleRpc(env, { jsonrpc: '2.0', id: 3, method: 'nope' })) as { error: { code: number } };
		expect(bad.error.code).toBe(-32601);
	});
	it('returns a protocol error for an unknown tool', async () => {
		const r = (await handleRpc({} as never, { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'nope' } })) as { error: { code: number; message: string } };
		expect(r.error.code).toBe(-32602);
		expect(r.error.message).toContain('tools/list');
	});
	it('returns a tool error as a result, not as a protocol error', async () => {
		const r = (await handleRpc({} as never, { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'search_episodes', arguments: { query: 'ab' } } })) as { result: { isError: boolean } };
		expect(r.result.isError).toBe(true);
	});
});

describe('REST API', () => {
	const get = (path: string, call: (tool: string, args: Record<string, unknown>) => Promise<unknown> = async (tool, args) => ({ tool, args }), method = 'GET') =>
		handleApi({ method }, new URL(path, 'https://mcp.reversim.com'), call);

	it('has one route for each tool, and the OpenAPI file describes all of them', () => {
		expect(ROUTES.map((r) => r.tool).sort()).toEqual(TOOLS.map((t) => t.name).sort());
		expect(Object.keys(openApi().paths)).toHaveLength(TOOLS.length);
	});
	it('marks every tool as read-only and gives it an output schema', () => {
		for (const t of TOOLS) {
			expect(t.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false });
			expect(Object.keys(t.outputSchema.properties).length).toBeGreaterThan(0);
		}
	});
	it('registers the same tools in the browser (WebMCP) as on the server', async () => {
		const registered: Record<string, unknown>[] = [];
		vi.stubGlobal('document', { modelContext: { registerTool: async (t: Record<string, unknown>) => registered.push(t) } });
		await import('../../scripts/webmcp');
		vi.unstubAllGlobals();
		const pick = ({ name, title, description, inputSchema }: Record<string, unknown>) => ({ name, title, description, inputSchema });
		expect(registered.map(pick)).toEqual(TOOLS.map((t) => pick({ ...t })));
	});
	it('maps a request to a tool call, and apiUrl does the opposite', async () => {
		const args = { episode: '2026-11-522-x', from_seconds: 0, to_seconds: 60 };
		expect((await get(apiUrl('get_transcript', args)))?.body).toEqual({ tool: 'get_transcript', args });
		expect((await get(apiUrl('search_episodes', { query: 'ניהול צוות & AI' })))?.body).toEqual({ tool: 'search_episodes', args: { query: 'ניהול צוות & AI' } });
	});
	it('returns errors as JSON with a code and a hint', async () => {
		const cases: [string, number, string][] = [
			['/api/v1/search/episodes', 400, 'invalid_parameter'],
			['/api/v1/episodes?limit=500', 400, 'invalid_parameter'],
			['/api/v1/episodes?limit=x', 400, 'invalid_parameter'],
			['/api/v1/predictions?status=x', 400, 'invalid_parameter'],
			['/api/v1/nope', 404, 'route_not_found'],
			['/api/v1/episodes/%E0%A4%A', 404, 'route_not_found'],
		];
		for (const [path, status, code] of cases) {
			expect(await get(path)).toMatchObject({ status, body: { error: { code, message: expect.any(String), hint: expect.any(String) } } });
		}
		const missing = await get('/api/v1/episodes/9999', async () => { throw new ToolError('No episode', 404); });
		expect(missing).toMatchObject({ status: 404, body: { error: { code: 'not_found' } } });
		expect(await get('/api/v1/episodes', undefined, 'POST')).toMatchObject({ status: 405 });
		expect(await get('/mcp')).toBeNull();
	});
});

describe('transcript passages', () => {
	it('groups lines into passages of about one minute', () => {
		const long = 'מילה '.repeat(100).trim();
		const raw = `[00:00] **רן**: שלום\n[00:05] **אורי**: היי\n[01:10] **רן**: ${long}\n[02:00] **אורי**: ${long}\nno timestamp`;
		const p = toPassages(raw);
		expect(p).toHaveLength(2);
		expect(p[0]).toEqual({ start: 0, text: `רן: שלום\nאורי: היי\nרן: ${long}` });
		expect(p[1].start).toBe(120);
	});
});

describe('access count helpers', () => {
	it('counts a connect and each tool call, and nothing else', async () => {
		const { statKeys } = await import('../../../mcp/src/index');
		expect(statKeys({ jsonrpc: '2.0', id: 1, method: 'initialize' })).toEqual(['connect']);
		expect(statKeys({ jsonrpc: '2.0', id: 1, method: 'tools/list' })).toEqual([]);
		expect(statKeys([
			{ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'search_episodes' } },
			{ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'x'.repeat(500) } },
			{ jsonrpc: '2.0', method: 'notifications/initialized' },
			null,
		])).toEqual(['search_episodes', 'unknown tool']);
		expect(statKeys('junk')).toEqual([]);
	});
	it('makes a short client name from the user agent', async () => {
		const { clientApp } = await import('../../../mcp/src/index');
		expect(clientApp('claude-code/2.1.0 (cli)')).toBe('claude-code');
		expect(clientApp('Mozilla/5.0 (Macintosh)')).toBe('Browser');
		expect(clientApp('python-httpx/0.27')).toBe('python-httpx');
		expect(clientApp(null)).toBe('Unknown');
		expect(clientApp('')).toBe('Unknown');
	});
});
