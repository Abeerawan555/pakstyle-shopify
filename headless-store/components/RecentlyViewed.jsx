'use client';
import { useShopping } from '../context/Shopping';
import ProductGrid from './ProductGrid';

export default function RecentlyViewed({ exclude, wrap = false }) {
  const { recent, items } = useShopping();
  const products = recent.filter(h => h !== exclude).map(h => items.find(p => p.handle === h)).filter(Boolean).slice(0, 4);
  if (!products.length) return null;
  return <section className={wrap ? 'wrap section recent' : 'section recent'}>
    <div className="section-title"><h2>Recently viewed</h2></div>
    <ProductGrid products={products}/>
  </section>;
}
