'use client';
import Link from 'next/link';
import Image from 'next/image';
import { Eye } from 'lucide-react';
import { SaveButton } from '../context/Wishlist';
import { useShopping } from '../context/Shopping';
import { money } from '../lib/catalog.mjs';

export default function ProductCard({ product }) {
  const { setPanel } = useShopping();
  return <article className="product-card">
    <div className="product-image">
      <Link href={'/products/' + product.handle} tabIndex={-1} aria-hidden="true">
        <Image src={product.image} fill alt="" unoptimized/>
        {product.look && <Image className="alternate" src={product.look} fill alt="" unoptimized />}
      </Link>
      <button className="peek" onClick={() => setPanel(product)} aria-haspopup="dialog"
        aria-label={'Quick view — ' + product.title}><span>Quick view</span><Eye size={18}/></button>
    </div>
    <Link href={'/products/' + product.handle}>
      <h3>{product.title}</h3>
      <p>{money(product.price, product.currency)} <small>{product.currency}</small></p>
    </Link>
    <SaveButton item={product} />
  </article>;
}
