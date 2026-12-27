// /openapi.json — the API description, from the same code as https://mcp.reversim.com/openapi.json.
import { openApi } from '../../mcp/src/api';

export function GET() {
	return new Response(JSON.stringify(openApi(), null, 1), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
