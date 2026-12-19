import Catalog from '../../components/Catalog';
import { getCatalog } from '../../lib/products';

export const metadata = { title: 'Shop all' };
export default async function Products() {
  return <Catalog items={await getCatalog()} />;
}
