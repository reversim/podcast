import type { CollectionEntry } from 'astro:content';
import { getCollection } from 'astro:content';
import { withBase } from './urls';

export type PostEntry = CollectionEntry<'posts'>;

export async function getAllPosts() {
	const posts = await getCollection('posts', ({ data }) => !data.draft);
	return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || (b.data.episode ?? 0) - (a.data.episode ?? 0));
}

export function getPostPath(entry: PostEntry) {
	if (entry.data.legacy_path) {
		const lp = entry.data.legacy_path.replace(/\.html$/, '');
		return lp.startsWith('/') ? lp : `/${lp}`;
	}
	const year = entry.data.date.getFullYear();
	const month = String(entry.data.date.getMonth() + 1).padStart(2, '0');
	return `/${year}/${month}/${entry.id}`;
}

export function getPostPermalink(entry: PostEntry) {
	return withBase(`${getPostPath(entry)}.html`);
}

// Group posts by the year/month in their URL (matches the legacy Blogger archive URLs).
export function getPostYearMonth(entry: PostEntry) {
	const [, year, month] = getPostPath(entry).split('/');
	return { year, month };
}
