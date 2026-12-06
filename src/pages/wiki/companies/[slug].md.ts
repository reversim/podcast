import { companyPages, personMarkdown, type Person } from '../../../lib/wikiPeople';

export async function getStaticPaths() {
	return (await companyPages()).map((p) => ({ params: { slug: p.slug }, props: { p } }));
}
export function GET({ props }: { props: { p: Person } }) {
	return new Response(personMarkdown('companies', props.p), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
