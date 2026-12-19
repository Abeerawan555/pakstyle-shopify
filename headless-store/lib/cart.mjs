export function isVariantId(id) {
  return typeof id === 'string' && /^gid:\/\/shopify\/ProductVariant\/[1-9]\d*$/.test(id);
}

export function validAction(input) {
  if (!input || typeof input !== 'object') return false;
  const { action, variantId, lineId, quantity } = input;
  const validQuantity = Number.isSafeInteger(quantity) && quantity > 0 && quantity <= 2147483647;
  switch (action) {
    case 'load':
    case 'clear':
      return true;
    case 'add':
      return isVariantId(variantId) && validQuantity;
    case 'update':
    case 'remove':
      return typeof lineId === 'string' && /^gid:\/\/shopify\/(?:Componentizable)?CartLine\/\S+$/.test(lineId)
        && (action === 'remove' || validQuantity);
    default:
      return false;
  }
}

export const initialCartState = { cart: null, itemCount: 0, loading: true, error: null };

const errors = {
  INVALID: 'This item cannot be added to your cart.',
  EXPIRED: 'Your cart expired. Please add your items again.',
  UNAVAILABLE: 'This variant is no longer available.',
  USER: 'Shopify could not apply this change. Check the item and quantity.',
  FAILED: 'Could not refresh your cart. Please try again.',
};

// A single FIFO covers hydration and every subsequent operation. Never replay an
// ambiguous network failure, as the write could have succeeded at Shopify.
export function createCartController(send, publish) {
  let state = initialCartState;
  let tail = Promise.resolve();
  let pending = 0;

  function update(patch) {
    state = { ...state, ...patch };
    publish(state);
  }

  function enqueue(input) {
    pending++;
    update({ loading: true, error: null });
    const run = async () => {
      try {
        if (!validAction(input)) {
          update({ error: errors.INVALID });
          return null;
        }
        const result = await send(input);
        if (result.error) {
          const error = Object.hasOwn(errors, result.error) ? errors[result.error] : errors.FAILED;
          update(result.error === 'EXPIRED' ? { cart: null, itemCount: 0, error } : { error });
          return null;
        }
        const { cart } = result;
        update({ cart, itemCount: cart?.totalQuantity ?? 0, error: null });
        return cart;
      } catch {
        update({ error: errors.FAILED });
        return null;
      } finally {
        pending--;
        update({ loading: pending > 0 });
      }
    };
    tail = tail.then(run, run);
    return tail;
  }

  return {
    load: () => enqueue({ action: 'load' }),
    addItem: (variantId, quantity = 1) => enqueue({ action: 'add', variantId, quantity }),
    updateQuantity: (lineId, quantity) => quantity === 0
      ? enqueue({ action: 'remove', lineId })
      : enqueue({ action: 'update', lineId, quantity }),
    removeItem: lineId => enqueue({ action: 'remove', lineId }),
    clearCart: () => enqueue({ action: 'clear' }),
  };
}
