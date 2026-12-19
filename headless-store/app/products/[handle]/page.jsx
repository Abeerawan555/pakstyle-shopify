import { notFound } from 'next/navigation';
import Link from 'next/link';
import { shopifyFetch } from '../../../lib/shopify';
import { getProductByHandle } from '../../../lib/queries';
import { getCatalog } from '../../../lib/products';
import ProductGrid from '../../../components/ProductGrid';
import ProductDetails from '../../../components/ProductDetails';

export async function generateMetadata({ params }) {
  const { handle } = await params;
  const item = (await getCatalog()).find(p => p.handle === handle);
  if (item) return { title: item.title, description: item.description };
  return { title: 'Product' };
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
  const match = p => p.groups.filter(c => c !== 'new-arrivals' && item.groups.includes(c)).length;
  const related = items.filter(p => p !== item).sort((a, b) => match(b) - match(a)).slice(0, 4);
  return <div className="wrap page pdp">
    <ProductDetails item={item} key={handle} />
    <section className="section"><div className="section-title"><h2>You may also like</h2></div>
      <ProductGrid products={related}/>
    </section>
  </div>;
}
