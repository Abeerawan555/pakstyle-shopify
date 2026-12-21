import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';

// Run against the production build, with no external network access or real store data.
const request = globalThis.fetch;
const domain = 'route-test.myshopify.com';
const product = {
  id: 'gid://shopify/Product/1',
  handle: 'sample-shirt',
  title: 'Sample shirt',
  images: { edges: [] },
  variants: { edges: [] },
  descriptionHtml: '<p>Product fixture</p>',
  priceRange: { minVariantPrice: { amount: '100', currencyCode: 'PKR' } },
};
const products = { edges: [{ node: product }] };
const cartId = 'gid://shopify/Cart/fixture?key=private-fixture';
let app, server, base;
let unexpectedRequests = 0;

async function storefrontFixture(url, options) {
  if (String(url) === 'https://' + domain + '/api/2026-10/graphql.json') {
    const { query, variables } = JSON.parse(options.body);
    const name = /^\s*query\s+(\w+)/.exec(query)?.[1];
    if (name === 'getProductByHandle' && variables.handle === product.handle) {
      return Response.json({ data: { product } });
    }
    if (name === 'getCollectionByHandle' && variables.handle === 'sample-collection') {
      return Response.json({ data: { collection: { title: 'Sample collection', products } } });
    }
    if (name === 'getPakstyleCatalog') {
      return Response.json({ data: Object.fromEntries(Array.from({ length: 8 }, (_, i) => ['p' + i, null])) });
    }
    if (name === 'getCart' && variables.id === cartId) {
      return Response.json({ data: { cart: { id: cartId, lines: { edges: [] }, totalQuantity: 0 } } });
    }
  }
  unexpectedRequests++;
  throw new Error('Unexpected outbound request in route test.');
}

before(async () => {
  process.env.NODE_ENV = 'production';
  process.env.NEXT_TELEMETRY_DISABLED = '1';
  process.env.SHOPIFY_STORE_DOMAIN = domain;
  process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN = 'x'.repeat(32);
  globalThis.fetch = storefrontFixture;
  const { default: next } = await import('next');
  app = next({ dev: false, hostname: '127.0.0.1', port: 0 });
  await app.prepare();
  server = createServer(app.getRequestHandler()).listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port;
});

after(async () => {
  server?.close();
  await app?.close();
  globalThis.fetch = request;
  assert.equal(unexpectedRequests, 0);
});

async function page(path, expected) {
  const response = await request(base + path, { redirect: 'error' });
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.ok(html.includes(expected), 'Expected page content missing at ' + path);
  assert.ok(!html.includes('Application error') && !html.includes('$RX('), 'Server rendering failed');
  return html;
}

test('homepage hero retains the campaign CTA and indicators without hotspot or arrow controls', async () => {
  const html = await page('/', 'Shop new arrivals');
  const hero = html.match(/<section class="hero"[\s\S]*?<\/section>/)?.[0];
  assert.ok(hero);
  assert.match(hero, /href="\/collections\/new-arrivals"/);
  assert.equal(hero.match(/aria-pressed=/g)?.length, 3);
  assert.equal(hero.match(/aria-pressed="true"/g)?.length, 1);
  assert.doesNotMatch(hero, /hotspot|Previous campaign|Next campaign|href="\/products\//);
});

test('product routes await handles for local and Shopify products', async () => {
  await page('/products/royal-navy-shalwar-kameez', 'Royal Navy Shalwar Kameez');
  await page('/products/sample-shirt', 'Product fixture');
});

test('collection route resolves the requested handle', async () => {
  await page('/collections/sample-collection', 'Sample collection');
});

test('preview products link to complementary looks and support demo-only shopping', async () => {
  await page('/products/truck-art-bomber-jacket', 'Complete the look');
  await page('/products/classic-white-kurta-pajama', 'Add to demo bag');
  await page('/cart', 'No checkout, payments or orders.');
});

test('studio and help pages render without unverified policy or size promises', async () => {
  await page('/about', 'About PakStyle');
  await page('/size-guide', 'How to measure');
  await page('/shipping-returns', 'Before you shop');
  await page('/faqs', 'Can I order a preview piece?');
});

test('search resolves encoded, empty and repeated query parameters', async () => {
  await page('/search?q=%20truck%20%26%20hoodie%20', 'Truck Art Streetwear Hoodie');
  await page('/search?q=%20shirt%20%26%20scarf%20', 'No matching pieces');
  await page('/search', 'Enter a query');
  await page('/search?q=first&q=second', 'Enter a query');
});

function loadCart(origin, body, cookie) {
  return request(base + '/api/cart', {
    method: 'POST',
    headers: {
      Origin: origin, 'Content-Type': 'application/json', 'X-PakStyle-Cart': '1',
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: JSON.stringify({ action: 'load', ...body }),
  });
}

test('NextRequest and NextResponse preserve the private cart cookie across reads', async () => {
  const response = await loadCart(base, { legacyId: cartId });
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie');
  assert.ok(cookie?.startsWith('pak_cart_id='));
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=lax', 'Path=/api/cart']) {
    assert.ok(cookie.toLowerCase().includes(flag.toLowerCase()), 'Missing cookie attribute ' + flag);
  }
  assert.match(response.headers.get('cache-control'), /no-store/);
  const data = await response.json();
  assert.equal(data.cart.totalQuantity, 0);
  assert.ok(!JSON.stringify(data).includes('private-fixture'));
  const restored = await loadCart(base, {}, cookie.split(';')[0]);
  assert.deepEqual(await restored.json(), data);
});

test('cart handler rejects foreign origins and invalid input before contacting Shopify', async () => {
  assert.equal((await loadCart('https://example.invalid', {})).status, 403);
  assert.equal((await loadCart(base, { action: 'unknown' })).status, 422);
});
