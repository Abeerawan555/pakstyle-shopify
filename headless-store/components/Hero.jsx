'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useState, useRef } from 'react';
import { ArrowLeft, ArrowRight, Plus } from 'lucide-react';
import { useShopping } from '../context/Shopping';
import { art } from '../lib/catalog.mjs';

const slides = [
  { photo: 'lahore', label: 'The Lahore Edit', title: ['Rooted in', 'Culture'], cta: 'Shop new arrivals',
    group: 'new-arrivals', handle: 'truck-art-bomber-jacket', alt: 'Embroidered olive bomber on the streets of Lahore' },
  { photo: 'tradition', label: 'Traditional Wear', title: ['Cut from', 'Tradition'], cta: 'Shop traditional wear',
    group: 'traditional-wear', handle: 'royal-navy-shalwar-kameez', alt: 'Gold embroidered navy shalwar kameez in a sandstone arcade' },
  { photo: 'calligraphy', label: 'The Streetwear Edit', title: ['Art on', 'The move'], cta: 'Shop streetwear',
    group: 'streetwear', handle: 'calligraphy-art-graphic-tee', alt: 'Black calligraphy tee against hand-painted truck art' },
];

export default function Hero() {
  const { items } = useShopping();
  const [active, setActive] = useState(0);
  const swipe = useRef(null);
  const slide = slides[active];
  const productTitle = items.find(item => item.handle === slide.handle)?.title || slide.label;
  const change = step => setActive(i => (i + step + slides.length) % slides.length);
  return <section className={'hero slide-' + active} aria-label="Campaigns" aria-roledescription="carousel"
    onTouchStart={e => { swipe.current = e.touches[0]; }}
    onTouchEnd={e => {
      const p = swipe.current;
      if (!p) return;
      const dx = e.changedTouches[0].clientX - p.clientX;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - p.clientY)) change(dx < 0 ? 1 : -1);
    }}>
    <Image key={slide.photo} className="hero-image" src={art(slide.photo)} alt={slide.alt} fill unoptimized
      preload={active === 0} fetchPriority={active ? 'high' : undefined} />
    <div className="wrap hero-body">
      <div className="hero-copy" key={active} aria-live="polite">
        <p className="eyebrow">{slide.label}</p>
        <h1>{slide.title[0]}<br/>{slide.title[1]}<span>.</span></h1>
        <Link className="button orange" href={'/collections/' + slide.group}>{slide.cta} <ArrowRight size={20}/></Link>
      </div>
      <Link className="hotspot" href={'/products/' + slide.handle} aria-label={'View ' + productTitle}>
        <Plus size={18} /><span>{productTitle}</span>
      </Link>
      <div className="hero-controls">
        <div className="steps">
          <span>0{active + 1}</span>
          {slides.map(({ label }, i) => <button key={label} aria-label={'Show ' + label} aria-pressed={active === i}
            onClick={() => setActive(i)} />)}
          <span>03</span>
        </div>
        <div className="arrows">
          <button aria-label="Previous campaign" onClick={() => change(-1)}><ArrowLeft size={20}/></button>
          <button aria-label="Next campaign" onClick={() => change(1)}><ArrowRight size={20}/></button>
        </div>
      </div>
    </div>
  </section>;
}
