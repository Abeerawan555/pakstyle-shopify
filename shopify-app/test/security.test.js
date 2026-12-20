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

async function fixture(t, role = 'viewer', upstream = async () => { throw new Error('Unexpected Shopify request'); }, writes = false) {
  const app = createApp({ ...env, ADMIN_ROLE: role, ADMIN_WRITES_ENABLED: String(writes) }, upstream);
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
    { SHOPIFY_ADMIN_ACCESS_TOKEN: '' }, { ADMIN_WRITES_ENABLED: 'yes' }]) {
    assert.throws(() => readConfig({ ...env, ...overrides }), /Invalid local admin/);
  }
  assert.equal(readConfig(env).role, 'viewer');
  assert.equal(readConfig(env).writes, false);
});

test('all pages, assets and APIs require a local login', async t => {
  const request = await fixture(t);
  for (const path of ['/', '/dashboard.html', '/products', '/discounts', '/public/styles.css',
    '/public/admin.js', '/api/dashboard', '/api/products/low-stock', '/api/products/bulk-tag', '/api/discounts', '/api/discounts/generate']) {
    const body = /bulk-tag|generate/.test(path) ? {} : undefined;
    const response = await request(path, body, { authorization: '' });
    assert.equal(response.status, 401);
    assert.match(response.headers.get('www-authenticate'), /^Basic/);
  }
  assert.equal((await request('/', undefined, { authorization: 'Basic invalid' })).status, 401);
  const html = await request('/');
  assert.equal(html.status, 200);
  assert.doesNotMatch(html.headers.get('content-security-policy'), /unsafe-inline/);
  assert.equal((await request('/api/dashboard', undefined, { 'sec-fetch-site': 'cross-site' })).status, 403);
});

test('viewer cannot write and omitted order scopes leave order KPIs unavailable', async t => {
  let calls = 0;
  const request = await fixture(t, 'viewer', async () => {
    calls++;
    return Response.json({ data: { shop: {},
      currentAppInstallation: { accessScopes: [] } } });
  });
  assert.equal((await request('/api/products/bulk-tag', {})).status, 403);
  assert.equal((await request('/api/discounts/generate', {})).status, 403);
  const response = await request('/api/dashboard');
  assert.equal(response.status, 200);
  const { kpis, products, permissions } = await response.json();
  assert.equal(kpis.orders.totalCount, null);
  assert.equal(kpis.products.totalCount, null);
  assert.equal(products, null);
  assert.equal(permissions.products, false);
  assert.equal(calls, 1);
});

test('operator writes require same origin, JSON and valid arguments', async t => {
  let calls = 0;
  const request = await fixture(t, 'operator', async (url, options) => {
    calls++;
    const { query, variables } = JSON.parse(options.body);
    if (query === queries.dashboard) return installation('write_products');
    assert.equal(query, queries.tag);
    assert.equal(variables.id, 'gid://shopify/Product/12');
    return Response.json({ data: { tagsAdd: { node: { id: variables.id }, userErrors: [] } } });
  }, true);
  const path = '/api/products/bulk-tag';
  const input = { productIds: ['12'], tag: 'Test' };
  assert.equal((await request(path, input, { origin: 'https://example.invalid' })).status, 403);
  assert.equal((await request(path, input, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await request(path, { ...input, productIds: ['../other'] })).status, 400);
  assert.equal((await request('/api/discounts/generate', { prefix: 'A', type: 'percentage', value: 101 })).status, 400);
  assert.equal((await request(path, input)).status, 200);
  assert.equal(calls, 2);
});

test('raw upstream errors are never returned', async t => {
  const request = await fixture(t, 'viewer', async () =>
    Response.json({ errors: [{ message: 'private upstream message' }] }));
  const response = await request('/api/products/low-stock');
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /private upstream/);
});

function installation(...scopes) {
  return Response.json({ data: { shop: { currencyCode: 'USD' },
    currentAppInstallation: { accessScopes: scopes.map(handle => ({ handle })) } } });
}

function page(nodes, endCursor = null) {
  return { nodes, pageInfo: { hasNextPage: !!endCursor, endCursor } };
}

test('dashboard follows product and variant cursors, omits untracked and unknown quantities from alerts', async t => {
  const request = await fixture(t, 'viewer', async (url, options) => {
    const { query, variables } = JSON.parse(options.body);
    assert.match(query, /^query /);
    if (query === queries.dashboard) return installation('read_products');
    if (query === queries.products) {
      const first = !variables.after;
      return Response.json({ data: { products: page([{ id: first ? 'one' : 'two', title: 'Item', tags: [],
        featuredMedia: { preview: { image: { url: 'https://example.invalid/p.jpg' } } } }], first ? 'p2' : null) } });
    }
    assert.equal(query, queries.stock);
    const variant = (id, quantity, tracked) => ({ id, inventoryQuantity: quantity, inventoryItem: { tracked },
      product: { id: variables.after ? 'two' : 'one' } });
    return Response.json({ data: { productVariants: variables.after ?
      page([variant('threshold', 5, true), variant('above', 6, true), variant('zero', 0, true)]) :
      page([variant('ignored', 0, false), variant('unknown', null, true), variant('negative', -3, true)], 'v2') } });
  });
  const result = await (await request('/api/dashboard')).json();
  assert.equal(result.kpis.products.totalCount, 2);
  assert.equal(result.products[0].image, null);
  assert.deepEqual(result.products[0].variants.map(v => v.quantity), [null, null, -3]);
  const { lowStock } = await (await request('/api/products/low-stock?threshold=5')).json();
  assert.deepEqual(lowStock.flatMap(p => p.lowVariants.map(v => v.id)), ['negative', 'threshold', 'zero']);
  assert.equal((await request('/api/products/low-stock?threshold=-2')).status, 400);
});

test('unavailable inventory stays unknown while products remain accessible', async t => {
  const request = await fixture(t, 'viewer', async (url, options) => {
    const { query, variables } = JSON.parse(options.body);
    if (query === queries.dashboard) return installation('read_products');
    if (query === queries.products) return Response.json({ data: { products: page([{ id: 'one' }]) } });
    if (variables.inventory) return Response.json({ errors: [{ extensions: { code: 'ACCESS_DENIED' } }] });
    return Response.json({ data: { productVariants: page([{ product: { id: 'one' } }]) } });
  });
  const result = await (await request('/api/dashboard')).json();
  assert.equal(result.inventoryAvailable, false);
  assert.equal(result.products[0].variants[0].quantity, null);
  assert.equal((await request('/api/products/low-stock')).status, 403);
});

test('server write lock, roles and missing scopes each block mutations', async t => {
  let calls = 0;
  const upstream = async (url, options) => {
    calls++;
    assert.equal(JSON.parse(options.body).query, queries.dashboard);
    return installation('read_products');
  };
  const tag = { productIds: ['12'], tag: 'New' };
  const locked = await fixture(t, 'operator', upstream);
  const viewer = await fixture(t, 'viewer', upstream, true);
  for (const request of [locked, viewer]) {
    assert.equal((await request('/api/products/bulk-tag', tag)).status, 403);
  }
  assert.equal(calls, 0);
  const operator = await fixture(t, 'operator', upstream, true);
  assert.equal((await operator('/api/products/bulk-tag', tag)).status, 403);
  assert.equal((await operator('/api/discounts/generate', { prefix: 'P', type: 'percentage', value: 5 })).status, 403);
  assert.equal((await (await operator('/api/discounts')).json()).discounts, null);
  assert.equal(calls, 3);
});

test('bulk removal deduplicates IDs, reports partial failures and redacts user errors', async t => {
  const request = await fixture(t, 'operator', async (url, options) => {
    const { query, variables } = JSON.parse(options.body);
    if (query === queries.dashboard) return installation('write_products');
    assert.equal(query, queries.untag);
    assert.deepEqual(variables.tags, ['Old']);
    return Response.json({ data: { tagsRemove: { node: { id: variables.id },
      userErrors: variables.id.endsWith('/2') ? [{ message: 'sensitive' }] : [] } } });
  }, true);
  const result = await request('/api/products/bulk-tag', { action: 'remove', productIds: ['1', 'gid://shopify/Product/1', '2'], tag: ' Old ' });
  assert.equal(result.status, 207);
  const report = await result.json();
  assert.equal(report.complete, false);
  assert.deepEqual(report.results.map(r => r.ok), [true, false]);
  assert.doesNotMatch(JSON.stringify(report), /sensitive/);
});

test('discount library and creation use Shopify codes and normalized inputs with mocked transport', async t => {
  const request = await fixture(t, 'operator', async (url, options) => {
    const { query, variables } = JSON.parse(options.body);
    if (query === queries.dashboard) return installation('write_discounts');
    if (query === queries.discounts) return Response.json({ data: { discountNodes: page([
      { discount: { title: 'Discount', status: 'ACTIVE', codes: { nodes: [{ code: 'TEST' }] } } },
    ]) } });
    assert.equal(query, queries.discount);
    assert.equal(variables.input.customerGets.value.percentage, 0.15);
    return Response.json({ data: { discountCodeBasicCreate: { codeDiscountNode: { id: 'mock' }, userErrors: [] } } });
  }, true);
  assert.equal((await (await request('/api/discounts')).json()).discounts[0].code, 'TEST');
  const result = await request('/api/discounts/generate', { prefix: 'test', value: 15, type: 'percentage' });
  assert.match((await result.json()).discountCode.code, /^TEST-[A-F0-9]{12}$/);
});

test('CSV escapes cell boundaries, neutralizes formulas and leaves unknown quantities empty', () => {
  const { inventoryCsv, stockLevel } = require('../public/report');
  const product = { title: 'Product "A",\nB', handle: '=A1', tags: [' +SUM(1,2)'] };
  const variant = { sku: '\t@bad', tracked: false, quantity: null };
  const csv = inventoryCsv([{ product, variant }], 5, 'USD');
  assert.ok(csv.includes('"Product ""A"",\nB"'));
  for (const field of ['=A1', ' +SUM(1,2)', '\t@bad']) assert.ok(csv.includes("\"'" + field + '"'));
  assert.ok(csv.endsWith('"false","","untracked",5\r\n'));
  assert.equal(stockLevel({ tracked: true, quantity: null }, 0), 'unknown');
  assert.equal(stockLevel({ tracked: true, quantity: 0 }, 0), 'out');
  assert.equal(stockLevel({ tracked: true, quantity: 5 }, 5), 'low');
  assert.equal(stockLevel({ tracked: true, quantity: 6 }, 5), 'healthy');
});
