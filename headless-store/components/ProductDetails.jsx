'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ZoomIn, Ruler, Plus } from 'lucide-react';
import { SaveButton } from '../context/Wishlist';
import { money, sizes, categoryName } from '../lib/catalog.mjs';
import AddToCartButton from './AddToCartButton';
import Dialog from './Dialog';
import SizeGuide from './SizeGuide';

function Photo({ view, title }) {
  return <Image className={view.kind} src={view.src} fill unoptimized alt={title + ' — ' + view.label} />;
}

function Gallery({ item }) {
  const views = [{ src: item.image, label: 'Full view', kind: 'full' },
    ...(item.look ? [{ src: item.look, label: 'Campaign styling', kind: 'styled' }] : []),
    { src: item.image, label: 'Detail', kind: 'detail' }];
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  return <div className="gallery">
    <button className="main-photo" onClick={() => setZoom(true)} aria-label="Zoom image">
      <Photo view={views[index]} title={item.title} /><span><ZoomIn size={20}/></span>
    </button>
    <div className="thumbs">{views.map((v, i) =>
      <button key={v.kind} onClick={() => setIndex(i)} aria-pressed={index === i} aria-label={v.label}>
        <Photo view={v} title={item.title} />
      </button>)}</div>
    {zoom && <Dialog label="Zoomed product" type="lightbox" close={() => setZoom(false)}>
      <div className="zoom-scroll">
        <button aria-label="Close zoom" onClick={() => setZoom(false)}>
          <Photo view={views[index]} title={item.title} />
        </button>
      </div>
    </Dialog>}
  </div>;
}

export default function ProductDetails({ item }) {
  const [size, setSize] = useState('');
  const [guide, setGuide] = useState(false);
  const variant = item.variants.find(v => v.size === size);
  const canChoose = item.variants.some(v => v.available);
  return <>
    <p className="crumb"><Link href="/">Home</Link> / <Link href="/products">Shop all</Link> / {item.title}</p>
    <div className="detail-layout">
      <Gallery item={item}/>
      <div className="spec">
        <Link className="eyebrow" href={'/collections/' + item.groups[0]}>{categoryName(item.groups[0])}</Link>
        <h1>{item.title}</h1>
        <div className="price">{money(variant?.amount ?? item.price, item.currency)} <small>{item.currency}</small></div>
        <p className="description">{item.description}</p>
        <p className="color"><strong>Color</strong> {item.color}</p>
        <div className="size-head"><strong>Size {size}</strong><button onClick={() => setGuide(true)}><Ruler size={16}/> Size guide</button></div>
        <div className="size-list" role="group" aria-label="Choose size">
          {sizes.map(value => <button key={value} aria-pressed={size === value}
            disabled={!item.preview && !item.variants.some(v => v.size === value && v.available)}
            onClick={() => setSize(value)}>{value}</button>)}
        </div>
        <div className="purchase">
          <AddToCartButton key={size} variant={variant} canChoose={canChoose} selected={!!size} />
          <SaveButton item={item} />
        </div>
        {!canChoose && <p className="availability">{item.preview ?
          'Collection preview. This piece isn’t available to purchase yet.' : 'This piece is currently out of stock.'}</p>}
        <details><summary>Fabric &amp; details <Plus/></summary><p>{item.details} Follow the garment care label for washing instructions.</p></details>
        <details><summary>Fit &amp; sizing <Plus/></summary><p>Use the <button onClick={() => setGuide(true)}>size guide</button> for approximate body measurements. <Link href="/contact">Contact us</Link> for fabric and fit questions.</p></details>
      </div>
    </div>
    {guide && <Dialog label="Size guide" close={() => setGuide(false)}><SizeGuide /></Dialog>}
  </>;
}
