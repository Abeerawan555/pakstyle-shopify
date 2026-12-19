'use client';
import { createContext, useEffect, useState } from 'react';
import { createCartController, initialCartState } from '../lib/cart.mjs';

export const CartContext = createContext({});

async function requestCart(input) {
  const run = async () => {
    const body = { ...input };
    if (input.action === 'load') {
      // One-time migration from the previous browser storage format.
      try { body.legacyId = localStorage.getItem('pak_cart_id'); } catch {}
    }
    const response = await fetch('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-PakStyle-Cart': '1' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
    const result = await response.json();
    if (!response.ok || !Object.hasOwn(result, 'cart')) {
      return { error: result.error || 'FAILED' };
    }
    if (body.legacyId) {
      try { localStorage.removeItem('pak_cart_id'); } catch {}
    }
    return result;
  };

  // Serialize operations across same-origin tabs when Web Locks are available.
  return navigator.locks ? navigator.locks.request('pakstyle-cart', run) : run();
}

export function CartProvider({ children }) {
  const [state, setState] = useState(initialCartState);
  const [controller] = useState(() => createCartController(requestCart, setState));

  useEffect(() => { controller.load(); }, [controller]);

  return (
    <CartContext.Provider value={{ ...state, ...controller }}>
      {children}
    </CartContext.Provider>
  );
}

export default CartProvider;
