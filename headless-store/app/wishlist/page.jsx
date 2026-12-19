import Catalog from '../../components/Catalog';
import { getCatalog } from '../../lib/products';

export const metadata = { title: 'Wishlist' };
export default async function Wishlist() {
  return <Catalog items={await getCatalog()} mode="wishlist" />;
}
