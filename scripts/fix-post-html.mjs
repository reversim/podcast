// Corrects the HTML of old posts after `astro build`. The old editors wrote lists that are not valid: a list directly
// inside a list, or items without a list. Screen readers then announce them incorrectly. The look does not change.
// Usage: node scripts/fix-post-html.mjs dist
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { load } from 'cheerio';

const LISTS = 'ul, ol';
const BARE_ITEM = '<li style="list-style-type: none"></li>';

/** Returns the corrected page, or the same string when there is nothing to correct. */
export function fixPostHtml(html) {
	const $ = load(html);
	const root = $('main');
	let changes = 0;
	const count = () => changes++;

	// Items without a list: put each run of them into one list.
	root.find('li').each((_, li) => {
		if (!li.parent || $(li).parent().is('ul, ol, menu')) return;
		const run = $(li).add($(li).nextUntil(':not(li)'));
		$(li).before('<ul></ul>');
		$(li).prev().append(run);
		count();
	});
	// Anything in a list that is not an item: put it into the item before it, or into an item without a bullet.
	root.find(LISTS).each((_, list) => {
		for (const node of [...list.childNodes]) {
			if (node.type === 'comment' || (node.type === 'text' && !node.data.trim())) continue;
			if (node.type === 'tag' && ['li', 'template'].includes(node.name)) continue;
			const before = $(node).prevAll('li').first();
			if (before.length) before.append(node);
			else $(node).wrap(BARE_ITEM);
			count();
		}
	});
	// A reference to an editor comment that is not on the page.
	root.find('[aria-details]').each((_, el) => {
		if ($(`[id="${$(el).attr('aria-details')}"]`).length) return;
		$(el).removeAttr('aria-details');
		count();
	});
	// A link with no content has no name, but the keyboard stops on it.
	root.find('a[href]').each((_, a) => {
		const el = $(a);
		if (el.text().trim() || el.find('img, svg, iframe').length || el.attr('aria-label') || el.attr('id') || el.attr('name')) return;
		el.replaceWith(el.contents());
		count();
	});
	// The colors of the old site, and links without an underline: use the link style of this site.
	root.find('.content a[style], .content a [style]').each((_, el) => {
		const old = $(el).attr('style');
		const style = old
			.split(/;(?![^(]*\))/)
			.filter((rule) => rule.trim() && !/^\s*(color|background[\w-]*|text-decoration[\w-]*)\s*:/i.test(rule))
			.join(';');
		if (style === old.replace(/;\s*$/, '')) return;
		if (style) $(el).attr('style', style.trim());
		else $(el).removeAttr('style');
		count();
	});
	// A definition list without terms is only a block of text.
	root.find('dl').each((_, dl) => {
		if ($(dl).children('dt').length) return;
		dl.name = 'div';
		$(dl).children('dd').each((_, dd) => {
			dd.name = 'div';
		});
		count();
	});
	// The first heading of a post is h2, because the title is h1.
	const first = root.find('.content').find('h2, h3, h4, h5, h6').first();
	if (first.length && first[0].name !== 'h2') {
		const from = first[0].name;
		root.find(`.content ${from}`).each((_, el) => {
			el.name = 'h2';
		});
		count();
	}
	return changes ? $.html() : html;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
	const dist = process.argv[2] ?? 'dist';
	let pages = 0;
	for (const year of readdirSync(dist).filter((d) => /^\d{4}$/.test(d))) {
		for (const file of readdirSync(join(dist, year), { recursive: true })) {
			if (!/^\d{2}[/\\][^/\\]+\.html$/.test(file)) continue;
			const path = join(dist, year, file);
			const html = readFileSync(path, 'utf8');
			const fixed = fixPostHtml(html);
			if (fixed === html) continue;
			writeFileSync(path, fixed);
			pages++;
		}
	}
	console.log(`fix-post-html: corrected ${pages} pages`);
}
