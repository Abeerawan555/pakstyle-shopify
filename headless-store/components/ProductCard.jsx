'use client';
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Eye } from 'lucide-react';
import { SaveButton } from '../context/Wishlist';
import { useShopping } from '../context/Shopping';
import { money } from '../lib/catalog.mjs';

const cardSizes = '(max-width: 900px) 46vw, (max-width: 1900px) 23vw, 420px';

export default function ProductCard({ product, heading: Heading }) {
  const [hovered, setHovered] = useState(false);
  const { setPanel } = useShopping();
  return <article className="product-card">
    <div className="product-image" onPointerEnter={event => {
      if (product.look && event.pointerType === 'mouse') setHovered(true);
    }}>
      <Link href={'/products/' + product.handle} prefetch={false} tabIndex={-1} aria-hidden="true">
        <Image src={product.image} fill alt="" sizes={cardSizes}/>
        {hovered && <Image className="alternate" src={product.look} fill alt="" sizes={cardSizes}
          onLoad={event => event.currentTarget.classList.add('ready')} />}
      </Link>
      <button className="peek" onClick={() => setPanel(product)} aria-haspopup="dialog"
        aria-label={'Quick view — ' + product.title}><span>Quick view</span><Eye size={18}/></button>
    </div>
    <Link href={'/products/' + product.handle}>
      <Heading className="card-title">{product.title}</Heading>
      <p>{money(product.price, product.currency)} <small>{product.currency}</small></p>
    </Link>
    <SaveButton item={product} />
  </article>;
}
