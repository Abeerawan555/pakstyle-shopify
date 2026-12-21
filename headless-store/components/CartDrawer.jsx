'use client';
import { useContext } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useShopping } from '../context/Shopping';
import { CartContext } from '../context/CartContext';
import { money } from '../lib/catalog.mjs';
import { MAX_DEMO_QTY } from '../lib/shopping.mjs';
import Dialog from './Dialog';
import dynamic from 'next/dynamic';

const ProductDetails = dynamic(() => import('./ProductDetails'), {
  loading: () => <div className="skeleton line-skeleton" role="status" aria-label="Loading product"/>,
});

export function DemoBag({ drawer = false }) {
  const { ready, demo, update, setPanel } = useShopping();
  const close = () => setPanel(null);
  const amount = cents => money((cents / 100).toFixed(2));
  return <div className="demo-bag">
    <div className="bag-caption">
      <span className="small-title"><ShoppingBag size={17}/> Demo bag · {demo.count}</span>
      <p>Preview only. No checkout, payments or orders.</p>
    </div>
    {!ready ? <div className="skeleton line-skeleton" role="status" aria-label="Loading demo bag"/> :
      !demo.rows.length ? <div className="empty">
        <ShoppingBag/><h2>Your demo bag is empty</h2>
        <p>Pick a size on any preview piece to try the bag.</p>
        <Link href="/products" className="button" onClick={close}>Explore the collection <ArrowRight size={17}/></Link>
        <Link className="text-link" href="/wishlist" onClick={close}>View wishlist</Link>
      </div> :
      <div className="demo-content">
        <ul className="demo-lines">{demo.rows.map(({ item, handle, size, quantity, cents }) => {
          const name = item.title + ', size ' + size;
          return <li key={handle + size} className="demo-line">
            <Image src={item.image} width={100} height={100} alt=""/>
            <div>
              <Link href={'/products/' + handle} onClick={close}>{item.title}</Link>
              <p>{item.color} · Size {size}</p>
              <div className="stepper">
                <button aria-label={'Decrease quantity for ' + name} disabled={quantity === 1}
                  onClick={() => update(handle, size, quantity - 1)}><Minus size={15}/></button>
                <output aria-label={'Quantity for ' + name}>{quantity}</output>
                <button aria-label={'Increase quantity for ' + name} disabled={quantity >= MAX_DEMO_QTY}
                  onClick={() => update(handle, size, quantity + 1)}><Plus size={15}/></button>
              </div>
            </div>
            <div><strong>{amount(cents)}</strong>
              <button className="icon" aria-label={'Remove ' + name}
                onClick={() => update(handle, size, 0, 'Removed from demo bag')}><Trash2 size={17}/></button>
            </div>
          </li>;
        })}</ul>
        <div className="demo-summary">
          <p aria-live="polite">Demo subtotal <strong>{amount(demo.subtotal)} USD</strong></p>
          {drawer && <Link href="/cart" className="button" onClick={close}>View shopping bag <ArrowRight size={17}/></Link>}
          {drawer ? <button className="text-link" onClick={close}>Continue browsing</button> :
            <Link href="/products" className="text-link">Continue browsing <ArrowRight size={16}/></Link>}
        </div>
      </div>}
  </div>;
}

export default function ShoppingOverlays() {
  const { panel, setPanel } = useShopping();
  const { itemCount } = useContext(CartContext);
  const close = () => setPanel(null);
  if (!panel) return null;
  if (panel === 'bag') return <Dialog key="bag" label="Shopping bag" type="drawer bag-drawer" close={close}>
    <h2>Shopping bag<span>.</span></h2>
    {!!itemCount && <Link className="real-link" href="/cart#shopify-bag" onClick={close}>View separate Shopify bag ({itemCount})</Link>}
    <DemoBag drawer/>
  </Dialog>;
  return <Dialog key={panel.handle} label={'Quick view — ' + panel.title} type="quick" close={close}>
    <ProductDetails item={panel} quick/>
  </Dialog>;
}
