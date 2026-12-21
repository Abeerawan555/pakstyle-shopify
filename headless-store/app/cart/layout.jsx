import { pageMetadata } from '../../lib/seo.mjs';

export const metadata = pageMetadata('/cart', 'Shopping bag',
  'Review your local demo selections. Checkout, orders and payments are disabled.', undefined, false);

export default function CartLayout({ children }) {
  return children;
}
