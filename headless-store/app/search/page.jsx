import { pageMetadata } from '../../lib/seo.mjs';
import Catalog from '../../components/Catalog';
import { getCatalog } from '../../lib/products';

export const metadata = pageMetadata('/search', 'Search',
  'Search the PakStyle collection by name, fabric, colour or style.', undefined, false);
export default async function Search({ searchParams }) {
  const { q } = await searchParams;
  const query = typeof q === 'string' ? q.trim().slice(0, 120) : '';
  return <Catalog key={query} items={await getCatalog()} mode="search" query={query} />;
}
