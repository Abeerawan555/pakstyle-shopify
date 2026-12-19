'use client';
import { useContext } from 'react';
import Link from 'next/link';
import { ArrowRight, Minus, Plus, ShoppingBag } from 'lucide-react';
import { CartContext } from '../../context/CartContext';
import { money } from '../../lib/catalog.mjs';

export default function CartPage() {
  const { cart, updateQuantity, removeItem, loading, error, load } = useContext(CartContext);
  const subtotal = cart?.cost?.subtotalAmount;
  return <div className="wrap page bag" aria-busy={loading}>
    <p className="crumb"><Link href="/">Home</Link> / Cart</p>
    <h1>Shopping bag<span>.</span></h1>
    {error && <p role="alert">{error} <button disabled={loading} onClick={load}>Refresh cart</button></p>}
    {cart?.lines?.length ? <div className="bag-grid">
      <div>{cart.lines.map(line => <article key={line.id}>
        <div><strong>{line.merchandise?.product?.title}</strong><p>{line.merchandise?.title}</p></div>
        <div className="quantities">
          <button aria-label="Decrease quantity" disabled={loading} onClick={() => updateQuantity(line.id, line.quantity - 1)}><Minus size={15}/></button>
          {line.quantity}
          <button aria-label="Increase quantity" disabled={loading} onClick={() => updateQuantity(line.id, line.quantity + 1)}><Plus size={15}/></button>
          <button disabled={loading} onClick={() => removeItem(line.id)}>Remove</button>
        </div>
      </article>)}</div>
      <div className="summary">{subtotal && <p>Subtotal <strong>{money(subtotal.amount, subtotal.currencyCode)} {subtotal.currencyCode}</strong></p>}
        {cart.checkoutUrl && !loading && !error && <a href={cart.checkoutUrl} className="button">Checkout <ArrowRight size={18}/></a>}
      </div>
    </div> : loading ? <p role="status" className="empty">Loading bag…</p> : !error && <div className="empty">
      <ShoppingBag/><h2>Your bag is empty</h2><p>Explore the latest collection or revisit your wishlist.</p>
      <Link href="/products" className="button">Shop all <ArrowRight size={18}/></Link><Link className="text-link" href="/wishlist">View wishlist</Link>
    </div>}
  </div>;
}
