// WebMCP: gives the archive tools to an AI agent that runs in the browser. A browser without WebMCP does nothing here.
// Chrome has the API at document.modelContext (https://developer.chrome.com/docs/ai/webmcp/imperative-api).
// The newest draft of the spec renames it to window.toolManager; no browser has that name yet (checked 2026-12-27).
import { TOOLS } from '../../mcp/src/tools';
import { apiUrl } from '../../mcp/src/api';

interface ModelContext {
	registerTool(tool: {
		name: string;
		title: string;
		description: string;
		inputSchema: object;
		outputSchema: object;
		annotations: { readOnlyHint: boolean };
		execute(args: Record<string, unknown>, options?: { signal?: AbortSignal }): Promise<unknown>;
	}): Promise<void> | void;
}

const modelContext =
	(document as { modelContext?: ModelContext }).modelContext ?? (navigator as { modelContext?: ModelContext }).modelContext;

if (modelContext) {
	for (const { name, title, description, inputSchema, outputSchema } of TOOLS) {
		Promise.resolve(
			modelContext.registerTool({
				name,
				title,
				description,
				inputSchema,
				outputSchema,
				annotations: { readOnlyHint: true },
				async execute(args, options) {
					const response = await fetch(apiUrl(name, args ?? {}), { signal: options?.signal });
					const body = await response.json();
					if (!response.ok) throw new Error(`${body.error.message} ${body.error.hint}`);
					return body;
				},
			}),
		).catch((e) => console.warn('WebMCP tool not registered:', name, e));
	}
}
