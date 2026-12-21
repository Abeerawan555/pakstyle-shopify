import ProductCard from './ProductCard';

export default function ProductGrid({ products, heading = 'h3' }) {
  return <div className="product-grid">
    {products.map(product => <ProductCard heading={heading} product={product} key={product.handle} />)}
  </div>;
}
