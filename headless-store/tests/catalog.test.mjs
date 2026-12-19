import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pakstyleProducts } from '../lib/pakstyle-products.js';
import { catalogProduct, filterCatalog, handles, money, searchCatalog, sizes } from '../lib/catalog.mjs';

const original = handle => pakstyleProducts.find(item => item.handle === handle);
const products = handles.map(handle => catalogProduct(original(handle), null));

test('all previews use verified USD draft prices and never expose synthetic variants', () => {
  assert.equal(products.length, 8);
  assert.deepEqual(products.map(p => p.price), ['83.99','59.99','41.99','47.99','23.99','65.99','33.99','29.99']);
  assert.deepEqual(sizes, ['S','M','L','XL']);
  assert.equal(products.flatMap(p => p.groups).length, 20);
  for (const p of products) {
    assert.ok(p.preview && p.currency === 'USD');
    assert.deepEqual(p.variants, []);
    assert.equal(readFileSync(new URL('../public' + p.image, import.meta.url)).toString('ascii', 8, 12), 'WEBP');
  }
});

test('catalog search covers the same eight products, titles, colors and categories', () => {
  for (const p of products) assert.ok(searchCatalog(products, p.title).includes(p));
  assert.equal(searchCatalog(products, 'TRUCK art').length, 2);
  assert.equal(searchCatalog(products, '  traditional  wear  ').length, 3);
  assert.equal(searchCatalog(products, 'off-white kurta')[0].handle, 'classic-white-kurta-pajama');
  assert.equal(searchCatalog(products, 'unrelated').length, 0);
  assert.equal(searchCatalog(products, '***').length, 0);
});

test('category filters and price ordering preserve cents without mutating merchandising order', () => {
  assert.equal(filterCatalog(products, 'outerwear', 'high').length, 3);
  assert.equal(filterCatalog(products, 'bottoms', 'name').length, 1);
  assert.equal(filterCatalog(products, '', 'low')[0].price, '23.99');
  assert.equal(filterCatalog([{ price: '1.65' }, { price: '1.12' }], '', 'low')[0].price, '1.12');
  assert.equal(products[0].price, '83.99');
  assert.equal(money('39.9'), '$39.90');
  assert.equal(money('1,999'), 'Price unavailable');
});

const bomber = original('truck-art-bomber-jacket');
function fromShopify(changes = {}) {
  const variant = { id: 'gid://shopify/ProductVariant/42', selectedOptions: [{ name: 'Size', value: 'M' }],
    price: { amount: '84.50', currencyCode: 'USD' }, sku: 'PS-BJ-OLV-M', availableForSale: true,
    currentlyNotInStock: false, ...changes };
  return catalogProduct(bomber, { id: 'gid://shopify/Product/9', handle: bomber.handle,
    availableForSale: true, variants: { edges: [{ node: variant }] } });
}

test('only the matching published, in-stock Shopify size can be purchased', () => {
  const live = fromShopify();
  assert.equal(live.price, '84.50');
  assert.equal(live.preview, false);
  assert.deepEqual(live.variants, [{ id: 'gid://shopify/ProductVariant/42', available: true, size: 'M', amount: '84.50' }]);
  for (const invalid of [{ sku: 'other' }, { id: 'pakstyle-v6' }, { availableForSale: false },
    { currentlyNotInStock: true }, { currentlyNotInStock: undefined }, { price: { amount: '6999', currencyCode: 'PKR' } }]) {
    assert.ok(!fromShopify(invalid).variants.some(v => v.available));
  }
});
