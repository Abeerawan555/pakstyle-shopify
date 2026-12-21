import { pageMetadata } from '../../lib/seo.mjs';
import Catalog from '../../components/Catalog';
import { getCatalog } from '../../lib/products';

export const metadata = pageMetadata('/products', 'Shop all',
  'Browse eight PakStyle menswear pieces, compare USD prices and save your favourites. Demo checkout is disabled.');
export default async function Products() {
  return <Catalog items={await getCatalog()} />;
}
