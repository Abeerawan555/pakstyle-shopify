const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createApp } = require('../index');
const { readConfig } = require('../security');
const queries = require('../lib/queries');

const env = {
  SHOP: 'example.myshopify.com',
  SHOPIFY_ADMIN_ACCESS_TOKEN: 'shpat_' + 'x'.repeat(32),
  ADMIN_USERNAME: 'test',
  ADMIN_PASSWORD: 'y'.repeat(32),
};
const auth = 'Basic ' + Buffer.from(env.ADMIN_USERNAME + ':' + env.ADMIN_PASSWORD).toString('base64');

async function fixture(t, role = 'viewer', upstream = async () => { throw new Error('Unexpected Shopify request'); }) {
  const app = createApp({ ...env, ADMIN_ROLE: role }, upstream);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  return (path, body, headers = {}) => fetch(origin + path, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: auth, origin, 'Content-Type': 'application/json', ...headers },
    body: body && JSON.stringify(body),
  });
}

test('invalid credentials, role, port or shop fail closed', () => {
  for (const overrides of [{ ADMIN_USERNAME: '' }, { SHOP: 'example.invalid' },
    { ADMIN_PASSWORD: 'short' }, { ADMIN_ROLE: 'superuser' }, { PORT: '70000' },
    { SHOPIFY_ADMIN_ACCESS_TOKEN: '' }]) {
    assert.throws(() => readConfig({ ...env, ...overrides }), /Invalid local admin/);
  }
  assert.equal(readConfig(env).role, 'viewer');
});

test('all pages, assets and APIs require a local login', async t => {
  const request = await fixture(t);
  for (const path of ['/', '/dashboard.html', '/products', '/discounts', '/public/styles.css',
    '/api/dashboard', '/api/products/low-stock', '/api/products/bulk-tag', '/api/discounts/generate']) {
    const body = /bulk-tag|generate/.test(path) ? {} : undefined;
    const response = await request(path, body, { authorization: '' });
    assert.equal(response.status, 401);
    assert.match(response.headers.get('www-authenticate'), /^Basic/);
  }
  assert.equal((await request('/', undefined, { authorization: 'Basic invalid' })).status, 401);
  assert.equal((await request('/')).status, 200);
});

test('viewer cannot write and omitted order scopes leave order KPIs unavailable', async t => {
  let calls = 0;
  const request = await fixture(t, 'viewer', async () => {
    calls++;
    return Response.json({ data: { shop: {}, productsCount: { count: 4 },
      currentAppInstallation: { accessScopes: [] } } });
  });
  assert.equal((await request('/api/products/bulk-tag', {})).status, 403);
  assert.equal((await request('/api/discounts/generate', {})).status, 403);
  const response = await request('/api/dashboard');
  assert.equal(response.status, 200);
  const { kpis } = await response.json();
  assert.equal(kpis.orders.totalCount, null);
  assert.equal(kpis.products.totalCount, 4);
  assert.equal(calls, 1);
});

test('operator writes require same origin, JSON and valid arguments', async t => {
  let calls = 0;
  const request = await fixture(t, 'operator', async (url, options) => {
    calls++;
    const { query, variables } = JSON.parse(options.body);
    assert.equal(query, queries.tag);
    assert.equal(variables.id, 'gid://shopify/Product/12');
    return Response.json({ data: { tagsAdd: { node: { id: variables.id }, userErrors: [] } } });
  });
  const path = '/api/products/bulk-tag';
  const input = { productIds: ['12'], tag: 'Test' };
  assert.equal((await request(path, input, { origin: 'https://example.invalid' })).status, 403);
  assert.equal((await request(path, input, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await request(path, { ...input, productIds: ['../other'] })).status, 400);
  assert.equal((await request('/api/discounts/generate', { prefix: 'A', type: 'percentage', value: 101 })).status, 400);
  assert.equal((await request(path, input)).status, 200);
  assert.equal(calls, 1);
});

test('raw upstream errors are never returned', async t => {
  const request = await fixture(t, 'viewer', async () =>
    Response.json({ errors: [{ message: 'private upstream message' }] }));
  const response = await request('/api/products/low-stock');
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /private upstream/);
});
