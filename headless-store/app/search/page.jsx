import Catalog from '../../components/Catalog';
import { getCatalog } from '../../lib/products';

export const metadata = { title: 'Search' };
export default async function Search({ searchParams }) {
  const { q } = await searchParams;
  const query = typeof q === 'string' ? q.trim().slice(0, 120) : '';
  return <Catalog key={query} items={await getCatalog()} mode="search" query={query} />;
}
