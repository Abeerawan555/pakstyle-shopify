import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { origin, jsonLd, pageMetadata, productSchema } from '../lib/seo.mjs';
import sitemap from '../app/sitemap.js';
import { catalogProduct, handles } from '../lib/catalog.mjs';
import { pakstyleProducts } from '../lib/pakstyle-products.js';

test('sitemap includes the whole public edit and excludes personal and search pages', () => {
  const urls = new Set(sitemap().map(entry => entry.url));
  assert.equal(urls.size, 20);
  for (const slug of handles) assert.ok(urls.has(origin + '/products/' + slug));
  for (const path of ['/cart', '/wishlist', '/search']) assert.ok(!urls.has(origin + path));
});

test('demo schema and social previews use real images without claiming an offer', () => {
  for (const product of pakstyleProducts) {
    const item = catalogProduct(product, null);
    const schema = productSchema(item);
    assert.match(schema.description, /Checkout is disabled/);
    for (const key of ['offers', 'review', 'aggregateRating', 'sku']) assert.ok(!(key in schema));
    const meta = pageMetadata('/products/' + item.handle, item.title, schema.description, { url: item.image });
    assert.equal(meta.alternates.canonical, schema.url);
    assert.equal(meta.openGraph.images[0].url, schema.image[0]);
    for (const src of schema.image) assert.ok(existsSync('public' + new URL(src).pathname));
  }
  const text = '</script><img>';
  assert.ok(!jsonLd({ text }).includes('<'));
  assert.equal(JSON.parse(jsonLd({ text })).text, text);
});

test('icons use actual ICO and PNG formats and fit small transfer budgets', () => {
  const icon = readFileSync('public/favicon.ico');
  const touch = readFileSync('app/icon.png');
  assert.equal(icon.readUInt32LE(), 65536);
  assert.equal(touch.subarray(1, 4).toString(), 'PNG');
  assert.ok(icon.length < 16000 && touch.length < 100000);
});
