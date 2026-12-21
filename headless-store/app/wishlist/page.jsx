import { pageMetadata } from '../../lib/seo.mjs';
import Catalog from '../../components/Catalog';
import { getCatalog } from '../../lib/products';

export const metadata = pageMetadata('/wishlist', 'Wishlist',
  'Browse PakStyle pieces you have saved on this device.', undefined, false);
export default async function Wishlist() {
  return <Catalog items={await getCatalog()} mode="wishlist" />;
}
