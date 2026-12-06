import { guestPages, personMarkdown, type Person } from '../../../lib/wikiPeople';

export async function getStaticPaths() {
	return (await guestPages()).map((p) => ({ params: { slug: p.slug }, props: { p } }));
}
export function GET({ props }: { props: { p: Person } }) {
	return new Response(personMarkdown('guests', props.p), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
