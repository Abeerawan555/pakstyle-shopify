'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ZoomIn, Ruler, Plus, ShoppingBag, ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';
import { SaveButton } from '../context/Wishlist';
import { useShopping } from '../context/Shopping';
import { money, sizes, categoryName } from '../lib/catalog.mjs';
import AddToCartButton from './AddToCartButton';
import Dialog from './Dialog';
import SizeGuide from './SizeGuide';

function Photo({ view, title, thumbnail = false, main = false }) {
  return <Image className={view.kind} src={view.src} fill
    unoptimized={!thumbnail && (!main || view.kind === 'detail')}
    sizes={thumbnail ? '76px' : '(max-width: 900px) 92vw, 47vw'}
    loading={main ? 'eager' : 'lazy'} fetchPriority={main ? 'high' : undefined}
    alt={title + ' — ' + view.label} />;
}

function Gallery({ item }) {
  const views = [{ src: item.image, label: 'Full view', kind: 'full' },
    ...(item.look ? [{ src: item.look, label: 'Campaign styling', kind: 'styled' }] : []),
    { src: item.image, label: 'Detail', kind: 'detail' }];
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const start = useRef(null);
  const moved = useRef(false);
  const step = offset => setIndex(i => (i + offset + views.length) % views.length);
  function swipe(e) {
    if (!start.current) return;
    const dx = e.changedTouches[0].clientX - start.current.clientX;
    const dy = e.changedTouches[0].clientY - start.current.clientY;
    moved.current = Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy);
    if (moved.current) step(dx < 0 ? 1 : -1);
    start.current = null;
  }
  const controls = <div className="gallery-nav">
    <button aria-label="Previous image" onClick={() => step(-1)}><ChevronLeft/></button>
    <button aria-label="Next image" onClick={() => step(1)}><ChevronRight/></button>
  </div>;
  return <div className="gallery" role="group" aria-label="Product images" onKeyDown={e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      step(e.key === 'ArrowRight' ? 1 : -1);
    }
  }}>
    <div className="photo-stage">
      <button className="main-photo" onClick={() => { if (!moved.current) setZoom(true); }}
        onPointerDown={() => { moved.current = false; }}
        onTouchStart={e => { start.current = e.touches[0]; }} onTouchEnd={swipe}
        aria-label="Zoom image">
        <Photo view={views[index]} title={item.title} main /><span><ZoomIn size={20}/></span>
      </button>
      {controls}
      <span className="sr-only" aria-live="polite">{views[index].label}, image {index + 1} of {views.length}</span>
    </div>
    <div className="thumbs">{views.map((v, i) =>
      <button key={v.kind} onClick={() => setIndex(i)} aria-pressed={index === i} aria-label={v.label}>
        <Photo view={v} title={item.title} thumbnail />
      </button>)}</div>
    {zoom && <Dialog label="Zoomed product" type="lightbox" close={() => setZoom(false)}>
      <div className="zoom-scroll" key={index} ref={el => {
        if (el) { el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2; el.scrollTop = (el.scrollHeight - el.clientHeight) / 2; }
      }}>
        <button aria-label="Close zoom" onClick={() => setZoom(false)}>
          <Photo view={views[index]} title={item.title} />
        </button>
      </div>
      {controls}
    </Dialog>}
  </div>;
}

export default function ProductDetails({ item, quick = false }) {
  const [size, setSize] = useState('');
  const [guide, setGuide] = useState(false);
  const [sticky, setSticky] = useState(false);
  const purchase = useRef(null);
  const { addDemo, ready, remember, setPanel } = useShopping();
  const variant = item.variants.find(v => v.size === size);
  const canChoose = item.variants.some(v => v.available);
  const disabled = value => !item.preview && !item.variants.some(v => v.size === value && v.available);
  const price = money(variant?.amount ?? item.price, item.currency);
  useEffect(() => { if (ready) remember(item.handle); }, [ready, remember, item.handle]);
  useEffect(() => {
    if (quick || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => setSticky(!entry.isIntersecting && entry.boundingClientRect.bottom < 64), { rootMargin: '-64px 0px 0px' });
    observer.observe(purchase.current);
    return () => observer.disconnect();
  }, [quick]);
  const action = item.preview ?
    <button className="button buy orange" disabled={!size || !ready} onClick={() => addDemo(item, size)}>
      <ShoppingBag size={18}/>Add to demo bag
    </button> : <AddToCartButton key={size} variant={variant} canChoose={canChoose} selected={!!size} />;
  const Title = quick ? 'h2' : 'h1';
  return <>
    {!quick && <p className="crumb"><Link href="/">Home</Link> / <Link href="/products">Shop all</Link> / {item.title}</p>}
    <div className="detail-layout">
      <Gallery item={item}/>
      <div className="spec">
        <Link className="eyebrow" href={'/collections/' + item.groups[0]} onClick={() => setPanel(null)}>{categoryName(item.groups[0])}</Link>
        <Title>{item.title}</Title>
        <div className="price">{price} <small>{item.currency}</small></div>
        {!quick && <p className="description">{item.description}</p>}
        <p className="color"><strong>Color</strong> {item.color}</p>
        <div className="size-head"><strong>Size {size}</strong><button onClick={() => setGuide(true)}><Ruler size={16}/> Size guide</button></div>
        <div className="size-list" role="group" aria-label="Choose size">
          {sizes.map(value => <button key={value} aria-pressed={size === value} disabled={disabled(value)}
            onClick={() => setSize(value)}>{value}</button>)}
        </div>
        <div className="purchase" ref={purchase}>{action}<SaveButton item={item} /></div>
        {item.preview ? <p className="availability">Demo only. Choose a size to try the bag. No orders or payments.</p> :
          !canChoose && <p className="availability">This piece is currently unavailable.</p>}
        {quick ? <Link className="text-link" href={'/products/' + item.handle} onClick={() => setPanel(null)}>
          View full details <ArrowUpRight size={16}/></Link> : <>
          <details><summary>Fabric &amp; details <Plus/></summary><p>{item.details} Follow the garment care label for washing instructions.</p></details>
          <details><summary>Fit &amp; sizing <Plus/></summary><p>Use the <button onClick={() => setGuide(true)}>size guide</button> for measuring tips. <Link href="/contact">Contact us</Link> for fabric and fit questions.</p></details>
        </>}
      </div>
    </div>
    {guide && <Dialog label="Size guide" close={() => setGuide(false)}><SizeGuide /></Dialog>}
    {sticky && <div className="sticky-buy">
      <strong>{price}<small>USD</small></strong>
      <select aria-label="Select size for bag" value={size} onChange={e => setSize(e.target.value)}>
        <option value="">Size</option>
        {sizes.map(s => <option key={s} disabled={disabled(s)}>{s}</option>)}
      </select>{action}
    </div>}
  </>;
}
