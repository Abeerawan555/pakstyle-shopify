'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { art } from '../lib/catalog.mjs';

const slides = [
  { photo: 'lahore', label: 'The Lahore Edit', title: ['Rooted in', 'Culture'], cta: 'Shop new arrivals',
    group: 'new-arrivals', alt: 'Embroidered olive bomber on the streets of Lahore' },
  { photo: 'tradition', label: 'Traditional Wear', title: ['Cut from', 'Tradition'], cta: 'Shop traditional wear',
    group: 'traditional-wear', alt: 'Gold embroidered navy shalwar kameez in a sandstone arcade' },
  { photo: 'calligraphy', label: 'The Streetwear Edit', title: ['Art on', 'The move'], cta: 'Shop streetwear',
    group: 'streetwear', alt: 'Black calligraphy tee against hand-painted truck art' },
];

const rotationMs = 5000;

export default function Hero() {
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);
  const swipe = useRef(null);
  const slide = slides[active];
  const paused = hovered || focused || touching;

  useEffect(() => {
    if (paused) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer;
    function schedule() {
      clearTimeout(timer);
      if (!motion.matches && !document.hidden) {
        timer = setTimeout(() => setActive((active + 1) % slides.length), rotationMs);
      }
    }
    schedule();
    motion.addEventListener('change', schedule);
    document.addEventListener('visibilitychange', schedule);
    return () => {
      clearTimeout(timer);
      motion.removeEventListener('change', schedule);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [active, paused]);

  function endTouch(event) {
    const start = swipe.current;
    swipe.current = null;
    setTouching(false);
    if (!start || event.type === 'touchcancel') return;
    const { clientX, clientY } = event.changedTouches[0];
    const dx = clientX - start.clientX;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(clientY - start.clientY)) {
      setActive(i => (i + (dx < 0 ? 1 : -1) + slides.length) % slides.length);
    }
  }

  return <section className="hero" aria-label="Campaigns" aria-roledescription="carousel"
    onPointerEnter={e => { if (e.pointerType === 'mouse') setHovered(true); }}
    onPointerLeave={e => { if (e.pointerType === 'mouse') setHovered(false); }}
    onFocus={e => setFocused(e.target.matches(':focus-visible'))}
    onBlur={() => setFocused(false)}
    onTouchStart={e => { swipe.current = e.touches[0]; setTouching(true); }}
    onTouchEnd={endTouch} onTouchCancel={endTouch}>
    {slides.map(({ photo, alt }, i) =>
      <Image key={photo} className={'hero-image slide-' + i} src={art(photo)} alt={alt}
        aria-hidden={i !== active} fill unoptimized loading="eager" fetchPriority={i === 0 ? 'high' : 'low'} />
    )}
    <div className="wrap hero-body">
      <div className="hero-copy" key={slide.photo}>
        <p className="eyebrow">{slide.label}</p>
        <h1>{slide.title[0]}<br/>{slide.title[1]}<span>.</span></h1>
        <Link className="button orange" href={'/collections/' + slide.group}>{slide.cta} <ArrowRight size={20}/></Link>
      </div>
      <div className="hero-controls">
        <div className="steps">
          <span>0{active + 1}</span>
          {slides.map(({ label }, i) => <button key={label} aria-label={'Show ' + label} aria-pressed={active === i}
            onClick={() => setActive(i)} />)}
          <span>03</span>
        </div>
      </div>
    </div>
  </section>;
}
