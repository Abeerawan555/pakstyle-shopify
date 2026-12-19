'use client';
import { useContext, useState } from 'react';
import { CartContext } from '../context/CartContext';
import { isVariantId } from '../lib/cart.mjs';

export default function AddToCartButton({ product, className, children }) {
  const { addItem, loading, error } = useContext(CartContext);
  const [failed, setFailed] = useState(false);
  const variant = product.variants?.edges?.find(({ node }) =>
    node?.availableForSale && isVariantId(node.id)
  )?.node;

  async function add() {
    if (!variant || loading) return;
    setFailed(!(await addItem(variant.id)));
  }

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={add}
        disabled={loading || !variant}
        title={!variant ? 'Currently unavailable for purchase' : undefined}
      >
        {children}
      </button>
      {failed && error && <p role="alert">{error}</p>}
    </>
  );
}
