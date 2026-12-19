import { validAction } from './cart.mjs';
import { StorefrontError } from './storefront.mjs';
import { getCart, getVariant, createCart, addCartLines, updateCartLines, removeCartLines } from './queries.js';

export function normalizeCart(cart) {
  if (cart === null) return null;
  if (!cart?.id || !Array.isArray(cart.lines?.edges) || cart.lines.pageInfo?.hasNextPage) {
    throw new StorefrontError('RESPONSE');
  }
  const lines = cart.lines.edges.map(({ node }) => {
    if (!node?.id || !Number.isInteger(node.quantity) || node.quantity < 1) {
      throw new StorefrontError('RESPONSE');
    }
    return node;
  });
  // The full ID contains a private cart key. Only the server may retain it.
  return {
    lines,
    totalQuantity: cart.totalQuantity ?? lines.reduce((sum, line) => sum + line.quantity, 0),
    cost: cart.cost,
    checkoutUrl: cart.checkoutUrl,
  };
}

function validCartId(value) {
  return typeof value === 'string' && value.length < 2048 && /^gid:\/\/shopify\/Cart\/\S+$/.test(value);
}

async function completeCart(cart, request) {
  if (!cart?.lines?.pageInfo?.hasNextPage) return normalizeCart(cart);
  const edges = [...cart.lines.edges];
  const cursors = new Set();
  let page = cart.lines.pageInfo;
  while (page.hasNextPage) {
    const after = page.endCursor;
    if (!after || cursors.has(after)) throw new StorefrontError('RESPONSE');
    cursors.add(after);
    const { data } = await request({ query: getCart, variables: { id: cart.id, after } });
    if (data.cart === null) throw new StorefrontError('EXPIRED');
    if (data.cart?.id !== cart.id || data.cart.totalQuantity !== cart.totalQuantity) {
      throw new StorefrontError('RESPONSE');
    }
    edges.push(...data.cart.lines.edges);
    page = data.cart.lines.pageInfo;
  }
  return normalizeCart({ ...cart, lines: { edges } });
}

export async function handleCart(input, cookie, request) {
  if (!validAction(input)) throw new StorefrontError('INVALID');
  const { action, variantId, lineId, quantity } = input;
  const savedId = cookie || (action === 'load' && input.legacyId);
  const cartId = validCartId(savedId) ? savedId : null;
  const read = async () => {
    if (!cartId) return null;
    const { data } = await request({ query: getCart, variables: { id: cartId } });
    if (data.cart === undefined) throw new StorefrontError('RESPONSE');
    return data.cart;
  };
  const result = async cart => ({ cart: await completeCart(cart, request), cartId: cart?.id ?? null });

  if (action === 'load') return result(await read());

  const lines = [{ merchandiseId: variantId, quantity }];
  async function create() {
    // Include the first line atomically. No empty cart or competing re-fetch.
    const { data } = await request({ query: createCart, variables: { input: { lines } } });
    if (!data.cartCreate?.cart) throw new StorefrontError('RESPONSE');
    return result(data.cartCreate.cart);
  }

  if (action === 'add') {
    const { data } = await request({ query: getVariant, variables: { id: variantId } });
    if (data.node?.id !== variantId || !data.node.availableForSale) {
      throw new StorefrontError('UNAVAILABLE');
    }
    if (!cartId) return create();
  } else if (!cartId) {
    throw new StorefrontError('EXPIRED');
  }

  let query, batches, field;
  if (action === 'add') {
    query = addCartLines;
    batches = [{ cartId, lines }];
    field = 'cartLinesAdd';
  } else if (action === 'update') {
    query = updateCartLines;
    batches = [{ cartId, lines: [{ id: lineId, quantity }] }];
    field = 'cartLinesUpdate';
  } else {
    let lineIds = [lineId];
    if (action === 'clear') {
      const current = await completeCart(await read(), request);
      if (!current) throw new StorefrontError('EXPIRED');
      if (!current.lines.length) return result(null);
      lineIds = current.lines.map(line => line.id);
    }
    query = removeCartLines;
    // Shopify accepts at most 250 elements in an input array.
    batches = [];
    for (let i = 0; i < lineIds.length; i += 250) {
      batches.push({ cartId, lineIds: lineIds.slice(i, i + 250) });
    }
    field = 'cartLinesRemove';
  }

  try {
    let cart;
    for (const variables of batches) {
      const { data } = await request({ query, variables });
      cart = data[field]?.cart;
      if (cart === null) throw new StorefrontError('USER');
      if (!cart) throw new StorefrontError('RESPONSE');
    }
    return result(cart);
  } catch (error) {
    // Only a definitive null from a separate read permits recovery. A failed
    // transport, rejected quantity or inventory error must not create a cart.
    if (!['USER', 'GRAPHQL'].includes(error.code) || await read() !== null) throw error;
    if (action === 'add') return create();
    throw new StorefrontError('EXPIRED');
  }
}
