import { handles, collections } from '../lib/catalog.mjs';
import { absolute } from '../lib/seo.mjs';

export default function sitemap() {
  return [
    '/', '/products', '/about', '/contact', '/size-guide', '/shipping-returns', '/faqs',
    ...collections.map(([handle]) => '/collections/' + handle),
    ...handles.map(handle => '/products/' + handle),
  ].map(path => ({ url: absolute(path) }));
}
