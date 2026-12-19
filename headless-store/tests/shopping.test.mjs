import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogProduct, filterCatalog, handles, searchCatalog } from '../lib/catalog.mjs';
import { pakstyleProducts } from '../lib/pakstyle-products.js';
import { changeBag, restoreBag, demoTotals, refine, recentHandles, recommendations, MAX_DEMO_QTY } from '../lib/shopping.mjs';

const items = handles.map(h => catalogProduct(pakstyleProducts.find(p => p.handle === h), null));
const [bomber, navy, hoodie, kurta, tee, vest, joggers] = items;
const handle = bomber.handle;
const line = { handle, size: 'M', quantity: 2 };
const noFilters = { groups: [], selected: [], min: '', max: '' };

test('bag identity includes size, quantities update in place and zero removes one size only', () => {
  let bag = changeBag([], items, handle, 'M', 1);
  bag = changeBag(bag, items, handle, 'L', 1);
  bag = changeBag(bag, items, handle, 'M', 2);
  assert.equal(bag.length, 2);
  assert.deepEqual(bag[0], line);
  assert.equal(demoTotals(bag, items).subtotal, 25197);
  assert.equal(demoTotals(bag, items).count, 3);
  assert.deepEqual(changeBag(bag, items, handle, 'L', 0), [line]);
  assert.equal(demoTotals(changeBag([line], items, handle, 'M', 0), items).subtotal, 0);
});

test('local storage never supplies prices, IDs, invalid quantities or arbitrary products', () => {
  const forged = { ...line, cents: 1, price: '0.01', id: 'gid://shopify/ProductVariant/999' };
  const saved = [null, { ...line, size: 'XX' }, { ...line, handle: '__proto__' },
    ...[-1, 0, 1.5, MAX_DEMO_QTY + 1, '2'].map(quantity => ({ ...line, quantity })),
    forged, line];
  assert.deepEqual(restoreBag(JSON.parse(JSON.stringify(saved)), items), [line]);
  assert.equal(demoTotals(saved, items).subtotal, 16798);
  assert.deepEqual(restoreBag({ lines: [line] }, items), []);
  assert.deepEqual(changeBag([], items, handle, 'M', Infinity), []);
});

test('demo bag rejects published products and never migrates lines to Shopify', () => {
  const changed = [{ ...bomber, preview: false }];
  assert.deepEqual(restoreBag([line], changed), []);
  assert.deepEqual(changeBag([], changed, handle, line.size, 1), []);
  assert.equal(demoTotals([line], changed).count, 0);
  assert.equal(demoTotals([line], [{ ...bomber, currency: 'PKR' }]).subtotal, 0);
});

test('price, category and size filters combine with search and cents-aware sorting', () => {
  const selected = { ...noFilters, selected: ['S', 'L'], groups: ['streetwear', 'traditional-wear'], min: '41.99', max: '59.99' };
  const hits = refine(items, selected);
  assert.deepEqual(hits, [navy, hoodie, kurta]);
  assert.deepEqual(filterCatalog(hits, '', 'low'), [hoodie, kurta, navy]);
  assert.deepEqual(refine(searchCatalog(items, 'truck'), selected), [hoodie]);
  assert.deepEqual(refine(items, { ...selected, max: '35' }), []);
  assert.deepEqual(refine(items, noFilters), items);
});

test('variants must match size and price on the same option', () => {
  const live = [{ preview: false, variants: [{ size: 'S', amount: '12.99' }, { size: 'M', amount: '30' }] }];
  assert.deepEqual(refine(live, { ...noFilters, selected: ['M'], max: '20' }), []);
  assert.deepEqual(refine(live, { ...noFilters, selected: ['S'], max: '20' }), live);
});

test('recent history keeps unique known handles in most-recent order', () => {
  assert.deepEqual(recentHandles([handle, hoodie.handle, null, handle, 'unknown']), [handle, hoodie.handle]);
  assert.deepEqual(recentHandles('malformed'), []);
});

test('complete looks are curated, without the current product or repeated recommendations', () => {
  assert.deepEqual(recommendations(items, bomber).look, [tee, joggers]);
  assert.deepEqual(recommendations(items, kurta).look, [vest]);
  for (const current of items) {
    const { look, related } = recommendations(items, current);
    const all = [current, ...look, ...related];
    assert.ok(look.length);
    assert.equal(new Set(all.map(item => item.handle)).size, all.length);
    assert.ok(related.every(p => p.groups.some(g => g !== 'new-arrivals' && current.groups.includes(g))));
  }
});
