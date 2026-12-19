'use client';
import { useContext, useState } from 'react';
import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { CartContext } from '../context/CartContext';
import { isVariantId } from '../lib/cart.mjs';

export default function AddToCartButton({ variant, canChoose, selected }) {
  const { addItem, loading, error } = useContext(CartContext);
  const [status, setStatus] = useState('');
  const enabled = variant?.available && isVariantId(variant.id);
  async function add() {
    if (!enabled || loading) return;
    setStatus('pending');
    setStatus(await addItem(variant.id) ? 'added' : 'failed');
  }
  return <>
    <button type="button" className="button buy" onClick={add} disabled={loading || !enabled}>
      <ShoppingBag size={19}/>
      {enabled ? (status === 'pending' ? 'Adding…' : 'Add to bag') :
        canChoose && !selected ? 'Select a size' : 'Currently unavailable'}
    </button>
    {status === 'failed' && error && <p role="alert">{error}</p>}
    {status === 'added' && <p role="status">Added to your bag. <Link href="/cart">View bag</Link></p>}
  </>;
}
