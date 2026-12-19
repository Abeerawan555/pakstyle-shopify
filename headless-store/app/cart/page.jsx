'use client';

import { useContext } from 'react';
import { CartContext } from '../../context/CartContext';

export default function CartPage(){
  const { cart, updateQuantity, removeItem, loading, error, load } = useContext(CartContext);

  if (!cart && loading) return <div className="container" role="status">Loading cart…</div>;
  if (!cart && !error) return <div className="container">Your cart is empty</div>;

  return (
    <div className="container" aria-busy={loading}>
      <h1 className="text-3xl font-semibold">Cart</h1>
      {error && <p role="alert">{error} <button disabled={loading} onClick={load}>Refresh cart</button></p>}
      <div className="mt-6">
        {cart?.lines?.length ? (
          <div>
            {cart.lines.map(line => (
              <div key={line.id} className="card mb-4">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="font-semibold">{line.merchandise?.product?.title}</div>
                    <div className="text-sm text-gray-600">{line.merchandise?.title}</div>
                  </div>
                  <div>
                    <button disabled={loading} onClick={()=>updateQuantity(line.id, line.quantity-1)}>-</button>
                    <span className="mx-2">{line.quantity}</span>
                    <button disabled={loading} onClick={()=>updateQuantity(line.id, line.quantity+1)}>+</button>
                    <button disabled={loading} onClick={()=>removeItem(line.id)} className="ml-4 text-red-600">Remove</button>
                  </div>
                </div>
              </div>
            ))}
            <div className="mt-4">
              <div className="font-semibold">Subtotal: {cart.cost?.subtotalAmount?.amount} {cart.cost?.subtotalAmount?.currencyCode}</div>
              <div className="mt-4">
                {cart.checkoutUrl && !loading && !error && <a href={cart.checkoutUrl} className="btn-accent">Checkout</a>}
              </div>
            </div>
          </div>
        ) : (
          !error && <div>Your cart is empty</div>
        )}
      </div>
    </div>
  );
}
