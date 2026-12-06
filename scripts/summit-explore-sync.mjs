// Saves per-year counts of Summit talks (all talks, and talks about AI and LLMs) in src/data/summit-year-stats.json.
// The Explore page draws the combined chart from this file, so the build needs no network.
// Run: node scripts/summit-explore-sync.mjs     (after each Summit, with summit-wiki-sync.mjs)
// The AI rule must stay equal to AI_WORDS in src/lib/explore.ts: a record counts when one word of a tag,
// technology or topic is in the list. The podcast side uses the same rule on its own tags and technologies.
import { writeFileSync } from 'node:fs';

const AI_WORDS = new Set(['ai', 'llm', 'llms', 'gpt', 'chatgpt', 'openai', 'claude', 'copilot', 'rag', 'agentic', 'anthropic', 'mcp', 'genai', 'gemini']);
const isAi = (items) => items.some((t) => String(t).toLowerCase().split(/[^a-z0-9]+/).some((w) => AI_WORDS.has(w)));

const text = await (await fetch('https://summit.reversim.com/wiki/talks.jsonl')).text();
const talks = text.split('\n').filter(Boolean).map((l) => JSON.parse(l));
const years = {};
for (const t of talks) {
	const y = (years[t.year] ??= { talks: 0, ai: 0 });
	y.talks++;
	if (isAi([...(t.tags ?? []), ...(t.technologies ?? []), ...(t.topics ?? [])])) y.ai++;
}
writeFileSync(new URL('../src/data/summit-year-stats.json', import.meta.url), JSON.stringify({ source: 'https://summit.reversim.com/wiki/talks.jsonl', years }, null, 1) + '\n');
console.log(talks.length, 'talks;', Object.entries(years).map(([y, v]) => `${y}: ${v.ai}/${v.talks}`).join(' '));
