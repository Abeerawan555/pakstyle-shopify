import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { SaveButton } from '../context/Wishlist';
import { money } from '../lib/catalog.mjs';

export default function ProductCard({ product }) {
  return <article className="product-card">
    <Link href={'/products/' + product.handle}>
      <div className="product-image">
        <Image src={product.image} fill alt={product.title} unoptimized />
        {product.look && <Image className="alternate" src={product.look} fill alt="" unoptimized />}
        <span className="peek">View product <ArrowUpRight size={17}/></span>
      </div>
      <h3>{product.title}</h3>
      <p>{money(product.price, product.currency)} <small>{product.currency}</small></p>
    </Link>
    <SaveButton item={product} />
  </article>;
}
