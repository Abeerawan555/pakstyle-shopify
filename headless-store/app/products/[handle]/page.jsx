import { pageMetadata, productDescription, productSchema, jsonLd } from '../../../lib/seo.mjs';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { shopifyFetch } from '../../../lib/shopify';
import { getProductByHandle } from '../../../lib/queries';
import { getCatalog } from '../../../lib/products';
import ProductGrid from '../../../components/ProductGrid';
import ProductDetails from '../../../components/ProductDetails';
import RecentlyViewed from '../../../components/RecentlyViewed';
import { recommendations } from '../../../lib/shopping.mjs';

export async function generateMetadata({ params }) {
  const { handle } = await params;
  const item = (await getCatalog()).find(p => p.handle === handle);
  if (item) return pageMetadata('/products/' + handle, item.title, productDescription(item), { url: item.image, alt: item.title });
  return { title: 'Product', robots: { index: false } };
}

export default async function ProductPage({ params }) {
  const { handle } = await params;
  const items = await getCatalog();
  const item = items.find(p => p.handle === handle);
  if (!item) {
    const { data: { product } } = await shopifyFetch({ query: getProductByHandle, variables: { handle } });
    if (!product) notFound();
    return <div className="wrap page empty"><h1>{product.title}</h1>
      <p>{product.description || product.descriptionHtml?.replace(/<[^>]*>/g, '')}</p>
      <p>Outside the current PakStyle collection.</p>
      <Link href="/products" className="button">Shop PakStyle</Link>
    </div>;
  }
  const { look, related } = recommendations(items, item);
  return <div className="wrap page pdp">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(productSchema(item)) }}/>
    <ProductDetails item={item} key={handle} />
    <section className="section look">
      <div className="section-title"><h2>Complete the look</h2></div>
      <ProductGrid products={look}/>
    </section>
    {!!related.length && <section className="section"><div className="section-title"><h2>You may also like</h2></div>
      <ProductGrid products={related}/>
    </section>}
    <RecentlyViewed exclude={handle}/>
  </div>;
}
