import { describe, it, expect } from 'vitest';
// @ts-expect-error plain .mjs module without types
import { fixPostHtml } from '../../../scripts/fix-post-html.mjs';

const page = (body: string) => `<!DOCTYPE html><html><head></head><body><main><div class="content">${body}</div></main></body></html>`;

describe('fixPostHtml', () => {
	it('does not touch a correct page', () => {
		const html = page('<h2>a</h2><ul><li>x<ul><li>y</li></ul></li></ul><a href="/x">z</a>');
		expect(fixPostHtml(html)).toBe(html);
	});
	it('moves a nested list into the item before it', () => {
		expect(fixPostHtml(page('<ul><li>x</li><ul><li>y</li></ul></ul>'))).toContain('<ul><li>x<ul><li>y</li></ul></li></ul>');
	});
	it('gives a first nested list an item without a bullet', () => {
		expect(fixPostHtml(page('<ul><ul><li>y</li></ul></ul>'))).toContain('<ul><li style="list-style-type: none"><ul><li>y</li></ul></li></ul>');
	});
	it('puts items without a list into one list', () => {
		expect(fixPostHtml(page('<div><li>a</li><li>b</li></div>'))).toContain('<div><ul><li>a</li><li>b</li></ul></div>');
	});
	it('removes old link colors and keeps the other styles', () => {
		expect(fixPostHtml(page('<a href="/x" style="color: #ed1c24; font-size: 13px;">z</a>'))).toContain('<a href="/x" style="font-size: 13px">z</a>');
	});
	it('starts the headings of a post at h2', () => {
		expect(fixPostHtml(page('<h3>a</h3><h3>b</h3>'))).toContain('<h2>a</h2><h2>b</h2>');
	});
});
