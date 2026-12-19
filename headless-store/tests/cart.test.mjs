import test from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'graphql';
import * as docs from '../lib/queries.js';
import { createStorefrontClient, StorefrontError } from '../lib/storefront.mjs';
import { createCartController } from '../lib/cart.mjs';
import { handleCart, normalizeCart } from '../lib/cart-service.mjs';

const variantId = 'gid://shopify/ProductVariant/123';
const lineId = 'gid://shopify/CartLine/123?cart=example';
const id = 'gid://shopify/Cart/example?key=example';
const add = { action: 'add', variantId, quantity: 1 };
const variant = { data: { node: { id: variantId, availableForSale: true } } };
const current = (quantity = 1) => ({
  id, checkoutUrl: 'https://example.invalid/checkout',
  lines: { edges: quantity ? [{ node: { id: lineId, quantity } }] : [] },
  cost: { subtotalAmount: { amount: '12.50', currencyCode: 'PKR' } },
});
const mockEnv = {
  SHOPIFY_STORE_DOMAIN: 'example.myshopify.com',
  SHOPIFY_STOREFRONT_ACCESS_TOKEN: 'x'.repeat(32),
};

test('all Storefront GraphQL documents parse and contain one operation', () => {
  for (const [name, doc] of Object.entries(docs)) {
    const ops = parse(doc).definitions.filter(def => def.kind === 'OperationDefinition');
    assert.equal(ops.length, 1);
    assert.equal(ops[0].name.value, name);
    assert.doesNotMatch(doc, /\b(?:priceV2|productByHandle)\b/);
  }
});

test('normalizes line edges, totals quantities and omits private cart ID', () => {
  const raw = current(2);
  raw.lines.edges.push({ node: { id: lineId + '2', quantity: 3 } });
  const cart = normalizeCart(raw);
  assert.equal(cart.lines[1].quantity, 3);
  assert.equal(cart.totalQuantity, 5);
  assert.equal(cart.checkoutUrl, raw.checkoutUrl);
  assert.deepEqual(cart.cost, raw.cost);
  assert.ok(!('id' in cart));
  assert.equal(normalizeCart(current(0)).totalQuantity, 0);
  assert.equal(normalizeCart(null), null);
  assert.throws(() => normalizeCart({ id, lines: [] }), StorefrontError);
});

test('validates inputs before sending any request', async () => {
  let calls = 0;
  const send = () => { calls++; };
  for (const input of [
    { ...add, variantId: 'pakstyle-v1' }, { ...add, variantId: 'gid://shopify/Product/1' },
    { ...add, variantId: 'gid://shopify/ProductVariant/0' }, { ...add, variantId: undefined },
    { ...add, quantity: 0 }, { ...add, quantity: 1.5 },
    { action: 'remove', lineId: variantId }, { action: 'update', lineId, quantity: -1 },
    { action: 'unknown' }, null,
  ]) await assert.rejects(handleCart(input, id, send), { code: 'INVALID' });
  const controller = createCartController(send, () => {});
  await controller.addItem('pakstyle-v1');
  assert.equal(calls, 0);
});

test('unavailable or unpublished variants never trigger a cart mutation', async () => {
  for (const node of [null, { id: variantId, availableForSale: false }]) {
    await assert.rejects(handleCart(add, null, async ({ query }) => {
      assert.equal(query, docs.getVariant);
      return { data: { node } };
    }), { code: 'UNAVAILABLE' });
  }
});

test('hydration, simultaneous adds and updates use one FIFO and one cart creation', async () => {
  let cookie, state, active = 0;
  const calls = [];
  const request = async ({ query, variables }) => {
    calls.push(query);
    if (query === docs.getVariant) return variant;
    if (query === docs.createCart) {
      assert.equal(variables.input.lines[0].merchandiseId, variantId);
      return { data: { cartCreate: { cart: current() } } };
    }
    assert.equal(variables.cartId, id);
    if (query === docs.addCartLines) return { data: { cartLinesAdd: { cart: current(2) } } };
    assert.deepEqual(variables.lines, [{ id: lineId, quantity: 3 }]);
    return { data: { cartLinesUpdate: { cart: current(3) } } };
  };
  const controller = createCartController(async input => {
    assert.equal(++active, 1);
    await new Promise(resolve => setTimeout(resolve, 2));
    const result = await handleCart(input, cookie, request);
    cookie = result.cartId;
    active--;
    return result;
  }, s => { state = s; });
  const load = controller.load();
  const first = controller.addItem(variantId);
  const second = controller.addItem(variantId);
  const update = controller.updateQuantity(lineId, 3);
  await load;
  assert.equal(state.loading, true);
  await Promise.all([first, second, update]);
  assert.deepEqual(calls, [docs.getVariant, docs.createCart, docs.getVariant, docs.addCartLines, docs.updateCartLines]);
  assert.equal(state.itemCount, 3);
  assert.equal(state.loading, false);
  assert.equal(state.error, null);
});

test('expired cart resolves to empty on hydration and creates once on a rejected add', async () => {
  const calls = [];
  const request = async ({ query }) => {
    calls.push(query);
    if (query === docs.getCart) return { data: { cart: null } };
    if (query === docs.getVariant) return variant;
    if (query === docs.createCart) return { data: { cartCreate: { cart: current() } } };
    throw new StorefrontError('USER');
  };
  assert.deepEqual(await handleCart({ action: 'load' }, id, request), { cart: null, cartId: null });
  const added = await handleCart(add, id, request);
  assert.equal(added.cart.totalQuantity, 1);
  assert.deepEqual(calls, [docs.getCart, docs.getVariant, docs.addCartLines, docs.getCart, docs.createCart]);
  await assert.rejects(handleCart({ action: 'remove', lineId }, id, request), { code: 'EXPIRED' });
});

test('failed writes preserve the last good state and never retry uncertain outcomes', async () => {
  for (const code of ['USER', 'GRAPHQL', 'TRANSPORT', 'HTTP']) {
    const calls = [];
    const request = async ({ query }) => {
      calls.push(query);
      if (query === docs.getVariant) return variant;
      if (query === docs.getCart) return { data: { cart: current() } };
      throw new StorefrontError(code);
    };
    await assert.rejects(handleCart(add, id, request), { code });
    assert.equal(calls.filter(q => q === docs.addCartLines).length, 1);
    assert.ok(!calls.includes(docs.createCart));
    if (code === 'TRANSPORT' || code === 'HTTP') assert.ok(!calls.includes(docs.getCart));
  }
  let state;
  const controller = createCartController(async input => {
    if (input.action === 'load') return { cart: normalizeCart(current(3)) };
    if (input.action === 'remove') return { error: 'EXPIRED' };
    throw new Error('upstream detail');
  }, s => { state = s; });
  await controller.load();
  await controller.addItem(variantId);
  assert.equal(state.itemCount, 3);
  assert.doesNotMatch(state.error, /upstream detail/);
  assert.equal(state.loading, false);
  await controller.updateQuantity(lineId, 0);
  assert.equal(state.cart, null);
  assert.equal(state.itemCount, 0);
  assert.match(state.error, /expired/);
  await controller.load();
  assert.equal(state.error, null);
});

test('clear removes server line IDs, ignoring caller-supplied IDs', async () => {
  const result = await handleCart({ action: 'clear', lineIds: ['bogus'] }, id, async ({ query, variables }) => {
    if (query === docs.getCart) return { data: { cart: current() } };
    assert.equal(query, docs.removeCartLines);
    assert.deepEqual(variables.lineIds, [lineId]);
    return { data: { cartLinesRemove: { cart: current(0) } } };
  });
  assert.deepEqual(result.cart.lines, []);
});

test('hydrates paginated carts and splits large clears into bounded batches', async () => {
  const edges = Array.from({ length: 251 }, (_, index) => ({
    node: { id: 'gid://shopify/CartLine/' + (index + 1), quantity: 1 },
  }));
  const removed = [];
  const request = async ({ query, variables }) => {
    if (query === docs.getCart) {
      const last = variables.after === 'cursor';
      const lines = {
        edges: last ? edges.slice(250) : edges.slice(0, 250),
        pageInfo: { hasNextPage: !last, endCursor: last ? null : 'cursor' },
      };
      return { data: { cart: { ...current(), lines, totalQuantity: 251 } } };
    }
    assert.equal(query, docs.removeCartLines);
    removed.push(variables.lineIds);
    return { data: { cartLinesRemove: { cart: current(removed.length === 1 ? 1 : 0) } } };
  };
  const loaded = await handleCart({ action: 'load' }, id, request);
  assert.equal(loaded.cart.lines.length, 251);
  assert.equal(loaded.cart.totalQuantity, 251);
  const cleared = await handleCart({ action: 'clear' }, id, request);
  assert.equal(cleared.cart.totalQuantity, 0);
  assert.deepEqual(removed.map(batch => batch.length), [250, 1]);
  assert.deepEqual(removed.flat(), edges.map(edge => edge.node.id));
});

test('invalid configuration fails closed and does not contact Shopify', async () => {
  let calls = 0;
  for (const env of [{}, { ...mockEnv, SHOPIFY_STORE_DOMAIN: 'evil.invalid' },
    { ...mockEnv, SHOPIFY_STOREFRONT_ACCESS_TOKEN: 'shpat_' + 'x'.repeat(32) }]) {
    await assert.rejects(createStorefrontClient(env, () => { calls++; })({ query: docs.getProducts }), { code: 'CONFIG' });
  }
  assert.equal(calls, 0);
});

test('HTTP, JSON, network, GraphQL and user errors never disclose upstream details', async () => {
  const secret = 'private upstream message';
  for (const [code, request] of [
    ['HTTP', async () => ({ ok: false })],
    ['TRANSPORT', async () => { throw new Error(secret); }],
    ['TRANSPORT', async () => ({ ok: true, json: async () => { throw new Error(secret); } })],
    ['GRAPHQL', async () => Response.json({ errors: [{ message: secret }], data: { cart: null } })],
    ['USER', async () => Response.json({ data: { cartCreate: { userErrors: [{ message: secret }] } } })],
    ['RESPONSE', async () => Response.json({})],
  ]) {
    const client = createStorefrontClient(mockEnv, request);
    await assert.rejects(client({ query: docs.getCart }), error =>
      error.code === code && !error.message.includes(secret));
  }
});
