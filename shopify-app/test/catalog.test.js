'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parse } = require('graphql');
const api = require('../catalog/graphql');
const { catalog, validateCatalog, stageInput, marker, owned, previousJacketImage } = require('../catalog/model');
const { pages, run } = require('../catalog/sync');
const { parseArgs } = require('../catalog/cli');

const locationId = 'gid://shopify/Location/42';
const connection = nodes => ({ nodes, pageInfo: { hasNextPage: false } });
const stage = 'https://shopify-staged-uploads.storage.googleapis.com/';
const fakeEnv = { SHOP: 'example.myshopify.com', SHOPIFY_ADMIN_ACCESS_TOKEN: 'fixture' };

function sandbox(t) {
  // Schema validation happens separately against live read-only introspection.
  t.mock.method(api, 'validateOperations', () => () => {});
  const shop = { id: 'gid://shopify/Shop/9', plan: { partnerDevelopment: true },
    currencyCode: 'USD', enabledPresentmentCurrencies: ['USD'] };
  const scopes = ['read_products', 'write_products', 'read_locations'];
  const db = {
    products: [], collections: [], productVariants: [],
    locations: [{ id: locationId, isActive: true, fulfillsOnlineOrders: true, isFulfillmentService: false }],
  };
  const writes = [];
  const details = new Map();
  const addSelections = (collection, sources) => {
    const picks = sources[0].source.inclusion.selections;
    assert.ok(picks.length > 0);
    for (const { productId } of picks) details.get(productId).collections.nodes.push({ id: collection.id });
  };
  const call = async (name, { input, id, ids, location, productId, variants: changes } = {}) => {
    if (name === 'schema') return {};
    if (name === 'shop') return { shop, currentAppInstallation: { accessScopes: scopes.map(handle => ({ handle })) } };
    if (name === 'categories') return { nodes: catalog.products.map(p => ({ ...p.category, isLeaf: true })) };
    if (Object.hasOwn(db, name)) return { [name]: connection(db[name]) };
    if (name === 'details') return { product: details.get(id) };
    if (name === 'stock') {
      assert.equal(location, locationId);
      return { nodes: ids.map(key => {
        const v = db.productVariants.find(row => row.id === key);
        const quantity = v.inventoryQuantity ?? 0;
        return { ...v, inventoryQuantity: quantity, product: db.products.find(p => p.id === v.product.id),
          inventoryItem: { tracked: true, inventoryLevel: { quantities:
            ['available', 'on_hand'].map(name => ({ name, quantity })) } } };
      }) };
    }
    writes.push({ name, input });
    if (name === 'productVariantsBulkUpdate') {
      return { productVariants: changes.map(change => {
        const row = db.productVariants.find(v => v.id === change.id && v.product.id === productId);
        assert.deepEqual(change.quantityAdjustments, [{ locationId, adjustment: 10, changeFromQuantity: 0 }]);
        assert.equal(row.inventoryQuantity ?? 0, 0);
        row.inventoryQuantity = 10;
        return { id: row.id };
      }) };
    }
    if (name === 'collectionUpdate') {
      assert.deepEqual(Object.keys(input), ['id', 'sourcesToCreate']);
      const collection = db.collections.find(c => c.id === input.id);
      addSelections(collection, input.sourcesToCreate);
      collection.sources = [{ __typename: 'CollectionConditionsSource', ...input.sourcesToCreate[0].source,
        shareable: false, inclusion: { conditions: [] }, exclusion: null }];
      return { collection };
    }
    if (name === 'collectionCreate') {
      const collection = { ...input, marker: input.metafields[0],
        sources: [{ __typename: 'CollectionConditionsSource', targetType: 'PRODUCTS', shareable: false,
          inclusion: { conditions: [] }, exclusion: null }],
        id: 'gid://shopify/Collection/' + (db.collections.length + 1) };
      db.collections.push(collection);
      addSelections(collection, input.sources);
      return { collection };
    }
    if (name === 'stagedUploadsCreate') {
      return { stagedTargets: [{ url: stage, resourceUrl: stage + input[0].filename, parameters: [] }] };
    }
    assert.equal(name, 'productSet');
    const product = { id: 'gid://shopify/Product/' + (db.products.length + 1), title: input.title,
      handle: input.handle, vendor: input.vendor, status: input.status, category: { id: input.category },
      marker: input.metafields[0] };
    db.products.push(product);
    const variants = input.variants.map(v => {
      const row = { ...v, id: 'gid://shopify/ProductVariant/' + (db.productVariants.length + 1),
        sku: v.inventoryItem.sku, product: { id: product.id },
        selectedOptions: v.optionValues.map(o => ({ name: o.optionName, value: o.name })) };
      db.productVariants.push(row);
      return row;
    });
    details.set(product.id, { collections: connection((input.collections || []).map(id => ({ id }))),
      media: connection([{ mediaContentType: 'IMAGE', status: 'READY' }]) });
    return { product: { ...product, variants: connection(variants) } };
  };
  const execute = (options = { locationId }, sendImage = async target => target.resourceUrl) =>
    run(call, options, () => {}, sendImage);
  return { db, writes, execute, scopes, shop, details };
}

test('preserves source descriptions, prices, handles and original image bytes', () => {
  assert.equal(validateCatalog().size, 8);
  const invalid = structuredClone(catalog);
  invalid.products[1].variants[0].sku = invalid.products[0].variants[0].sku;
  assert.throws(() => validateCatalog(invalid), /Duplicate/);
  const modified = structuredClone(catalog);
  modified.products[0].image.sha256 = '';
  assert.throws(() => validateCatalog(modified), /checksum/);
});

test('USD demo prices are required, decimal, bounded and preserve the original ordering', () => {
  const incorrect = structuredClone(catalog);
  incorrect.currency = 'PKR';
  assert.throws(() => validateCatalog(incorrect), /defaults/);
  for (const value of [undefined, null, 4999, '4999', '4999.00', '0.59', '59,99', '19.99']) {
    const invalid = structuredClone(catalog);
    invalid.products[0].priceUSD = value;
    assert.throws(() => validateCatalog(invalid), /USD/);
  }
});

test('dry run is the CLI default and conflicting or unconfirmed flags fail', () => {
  assert.throws(() => parseArgs(['--stock-drafts']));
  assert.equal(parseArgs(['--stock-drafts', '--location=' + locationId]).stockDrafts, true);
  assert.equal(parseArgs([]).apply, false);
  assert.equal(parseArgs(['--dry-run', '--no-stock']).noStock, true);
  assert.equal(parseArgs(['--location=' + locationId]).locationId, locationId);
  for (const flags of [['--apply'], ['--apply', '--dry-run'], ['--no-stock', '--location=' + locationId],
    ['--force'], ['--location=1'], ['--dry-run', '--confirm=' + 'a'.repeat(64)]]) {
    assert.throws(() => parseArgs(flags));
  }
});

test('operation allowlist and dry transport cannot send mutations', async () => {
  for (const source of Object.values(api.queries)) assert.equal(parse(source).definitions[0].operation, 'query');
  let sent = 0;
  const locked = api.client(fakeEnv, false, async () => { sent++; });
  for (const [name, source] of Object.entries(api.mutations)) {
    assert.equal(parse(source).definitions[0].operation, 'mutation');
    await assert.rejects(locked(name), /not allowed/);
  }
  await assert.rejects(locked('arbitrary'), /not allowed/);
  const unlocked = api.client(fakeEnv, true, async () => { sent++; });
  await assert.rejects(unlocked('productSet', { input: { status: 'DRAFT', id: 'existing' } }), /Only new/);
  await assert.rejects(unlocked('productSet', { input: { status: 'DRAFT', handle: catalog.products[0].handle,
    variants: catalog.products[0].variants.map(() => ({ price: '4999.00' })), files: [] } }), /USD/);
  assert.equal(sent, 0);
  assert.throws(() => api.client({ ...fakeEnv, SHOP: 'example.myshopify.com.bad.example' }));
});

test('HTTP, version, GraphQL, userErrors and malformed results fail without echoing responses', async () => {
  const rejects = async (body, status, version, pattern) => {
    const call = api.client(fakeEnv, true, async () => new Response(JSON.stringify(body), {
      status, headers: { 'x-shopify-api-version': version },
    }));
    await assert.rejects(call('collectionCreate'), e => pattern.test(e.message) && !e.message.includes('private'));
  };
  await rejects({ message: 'private' }, 403, api.version, /HTTP/);
  await rejects({}, 200, '2026-07', /version/);
  await rejects({ data: {}, errors: [{ message: 'private' }] }, 200, api.version, /GraphQL/);
  await rejects({ data: { collectionCreate: { userErrors: [{ message: 'private' }] } } },
    200, api.version, /rejected/);
  await rejects({ data: {} }, 200, api.version, /missing payload/);
});

test('staged upload uses JPEG bytes and no Admin headers, rejects redirects and foreign origins', async () => {
  const target = { url: stage, resourceUrl: stage + 'image.jpg', parameters: [{ name: 'key', value: 'example' }] };
  const bytes = validateCatalog().values().next().value;
  const result = await api.upload(target, bytes, 'image.jpg', async (url, options) => {
    assert.equal(url, stage);
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers, undefined);
    assert.deepEqual([...options.body.keys()], ['key', 'file']);
    assert.equal(options.body.get('file').type, 'image/jpeg');
    assert.deepEqual(Buffer.from(await options.body.get('file').arrayBuffer()), bytes);
    return { ok: true };
  });
  assert.equal(result, target.resourceUrl);
  await assert.rejects(api.upload({ ...target, url: 'https://example.org' }, bytes, 'image.jpg',
    async () => assert.fail()), /Unexpected/);
  await assert.rejects(api.upload(target, bytes, 'image.jpg', async () => ({ ok: false })), /failed/);
});

test('all pages are scanned, bad cursors fail closed', async () => {
  const first = { products: { nodes: [1], pageInfo: { hasNextPage: true, endCursor: 'next' } } };
  assert.deepEqual(await pages(async (_, { after }) => after ? { products: connection([2]) } : first,
    'products'), [1, 2]);
  await assert.rejects(pages(async () => first, 'products'), /cursor/);
});

test('non-USD base currency, non-development shops and missing access block every write', async t => {
  const { shop, scopes, writes, execute } = sandbox(t);
  shop.currencyCode = 'PKR';
  shop.plan.partnerDevelopment = false;
  scopes.splice(1);
  const report = await execute({});
  assert.equal(report.blockers.length, 5);
  assert.equal(report.confirmation, undefined);
  await assert.rejects(execute({ apply: true }), /Blocked/);
  assert.equal(writes.length, 0);
});

test('unrelated title, handle suffix, SKU and automated collection collisions stop the entire run', async t => {
  const { db, execute, writes } = sandbox(t);
  const [a, b, c] = catalog.products;
  db.products.push({ id: 'gid://shopify/Product/1', title: a.title.toUpperCase(), handle: 'other' },
    { id: 'gid://shopify/Product/2', title: 'Other name', handle: b.handle + '-1' });
  db.productVariants.push({ id: 'gid://shopify/ProductVariant/1', product: { id: db.products[0].id },
    sku: c.variants[0].sku.toLowerCase() });
  db.collections.push({ id: 'gid://shopify/Collection/1', handle: 'streetwear', title: 'Streetwear',
    sources: [{ __typename: 'CollectionConditionsSource', inclusion: { conditions: [{}] } }] });
  const report = await execute();
  assert.equal(report.blockers.length, 4);
  assert.equal(report.create.products.length, 5);
  await assert.rejects(execute({ locationId, apply: true, confirm: 'stale' }), /Blocked/);
  assert.deepEqual(writes, []);
});

test('demo stock requires an eligible location and a matching plan confirmation', async t => {
  const { db, execute, writes } = sandbox(t);
  const plan = await execute();
  db.locations[0].isActive = false;
  assert.ok((await execute()).blockers.some(b => b.includes('Ineligible')));
  await assert.rejects(execute({ apply: true, confirm: plan.confirmation, noStock: true }), /stale/);
  assert.equal(writes.length, 0);
});

test('simulated creation maps returned GIDs, preserves unrelated data and repeats without writes', async t => {
  const { db, writes, execute } = sandbox(t);
  const unrelated = { id: 'gid://shopify/Product/500', handle: 'example', title: 'Other' };
  db.products.push(structuredClone(unrelated));
  const plan = await execute();
  assert.deepEqual(plan.blockers, []);
  assert.equal(writes.length, 0);
  assert.equal(plan.create.units, 320);
  assert.equal(plan.create.memberships, 20);
  assert.equal(plan.mapping[catalog.products[0].handle].productId, null);
  const result = await execute({ locationId, apply: true, confirm: plan.confirmation });
  assert.equal(writes.length, 21);
  assert.equal(db.collections.length, 5);
  assert.equal(db.productVariants.length, 32);
  assert.deepEqual(db.products[0], unrelated);
  for (const { input } of writes.filter(w => w.name === 'productSet')) {
    assert.equal(input.id, undefined);
    assert.equal(input.status, 'DRAFT');
    assert.equal(input.files[0].duplicateResolutionMode, 'APPEND_UUID');
    assert.equal(input.variants.length, 4);
    assert.deepEqual(input.variants[0].inventoryQuantities, [{ locationId, name: 'available', quantity: 10 }]);
    const ids = result.mapping[input.handle];
    assert.equal(ids.productId, db.products.find(p => p.handle === input.handle).id);
    for (const v of input.variants) assert.equal(ids.variants[v.inventoryItem.sku],
      db.productVariants.find(row => row.sku === v.inventoryItem.sku).id);
  }
  const repeat = await execute();
  assert.equal(repeat.create.variants, 0);
  assert.deepEqual(repeat.mapping, result.mapping);
  await execute({ locationId, apply: true, confirm: repeat.confirmation });
  assert.equal(writes.length, 21);
  db.collections[0].sources[0].inclusion.conditions.push({ id: 'condition' });
  assert.ok((await execute()).blockers.some(b => b.includes('Collection conflict')));
  db.collections[0].sources[0].inclusion.conditions.pop();
  db.productVariants.pop();
  assert.equal((await execute()).blockers.length, 1);
});

test('all 32 variants use USD and a price discrepancy blocks subsequent runs', async t => {
  const { db, execute, writes } = sandbox(t);
  const plan = await execute({ noStock: true });
  const prices = ['59.99', '41.99', '47.99', '23.99', '65.99', '83.99', '33.99', '29.99'];
  assert.equal(plan.baseCurrency, 'USD');
  assert.deepEqual(Object.values(plan.pricesUSD), prices);
  await execute({ noStock: true, apply: true, confirm: plan.confirmation });
  assert.deepEqual(writes.filter(w => w.name === 'productSet').flatMap(w => w.input.variants.map(v => v.price)),
    prices.flatMap(price => Array(4).fill(price)));
  db.productVariants[0].price = '4999.00';
  const repeat = await execute({ noStock: true });
  assert.equal(repeat.confirmation, undefined);
  assert.ok(repeat.blockers.some(b => b.includes('Unexpected variant')));
});

test('only an empty, owned collection without a source can receive a new manual source', async t => {
  const { execute, db, writes } = sandbox(t);
  const plan = await execute();
  await execute({ locationId, apply: true, confirm: plan.confirmation });
  const c = db.collections[0];
  c.sources = [];
  c.productsCount = { count: 1, precision: 'EXACT' };
  assert.ok((await execute()).blockers.some(b => b.includes('Collection conflict')));
  c.productsCount.count = 0;
  const repair = await execute();
  assert.deepEqual(repair.create.manualSources, [c.handle]);
  await execute({ locationId, apply: true, confirm: repair.confirmation });
  assert.equal(writes.filter(w => w.name === 'collectionUpdate').length, 1);
  assert.deepEqual((await execute()).create.manualSources, []);
});

test('stock assignment requires location inventory access and never replenishes a repeat run', async t => {
  const { db, execute, scopes, writes } = sandbox(t);
  const plan = await execute({ noStock: true });
  await execute({ noStock: true, apply: true, confirm: plan.confirmation });
  const args = { locationId, stockDrafts: true };
  assert.ok((await execute(args)).blockers.includes('Missing read_inventory'));
  scopes.push('read_inventory');
  assert.equal((await execute(args)).unitsToAssign, 320);
  db.productVariants[0].inventoryQuantity = 1;
  await assert.rejects(execute(args), /Unexpected existing/);
  db.productVariants[0].inventoryQuantity = 0;
  const ready = await execute(args);
  assert.equal((await execute({ ...args, apply: true, confirm: ready.confirmation })).stockVerified, true);
  assert.equal(db.productVariants.reduce((sum, v) => sum + v.inventoryQuantity, 0), 320);
  const next = await execute(args);
  assert.equal(next.unitsToAssign, 0);
  await assert.rejects(execute({ ...args, apply: true, confirm: ready.confirmation }), /stale/);
  await execute({ ...args, apply: true, confirm: next.confirmation });
  assert.equal(writes.filter(w => w.name === 'productVariantsBulkUpdate').length, 8);
});

test('a failed initial upload leaves collections and products untouched', async t => {
  const { execute, writes } = sandbox(t);
  const plan = await execute();
  await assert.rejects(execute({ locationId, apply: true, confirm: plan.confirmation }, async () => {
    throw new Error('image failure');
  }), /image failure/);
  assert.deepEqual(writes.map(w => w.name), ['stagedUploadsCreate']);
});

test('partial failure needs a new dry run and never replenishes existing drafts', async t => {
  const { db, execute, writes } = sandbox(t);
  const plan = await execute({ noStock: true });
  let uploads = 0;
  await assert.rejects(execute({ noStock: true, apply: true, confirm: plan.confirmation }, async target => {
    if (++uploads === 2) throw new Error('interrupted');
    return target.resourceUrl;
  }), /interrupted/);
  assert.equal(db.products.length, 1);
  assert.equal(writes.filter(w => w.name === 'productSet').length, 1);
  assert.equal(db.productVariants[0].inventoryQuantities, undefined);
  const next = await execute({ noStock: true });
  assert.equal(next.create.collections.length, 5);
  assert.equal(next.create.memberships, 20);
  assert.equal(next.create.products.length, 7);
  assert.equal(next.create.units, 0);
  await assert.rejects(execute({ noStock: true, apply: true, confirm: plan.confirmation }), /stale/);
});

test('corrected jacket PNG keeps its bytes and MIME type through staging and upload', async () => {
  const p = catalog.products.find(item => item.handle === 'truck-art-bomber-jacket');
  const bytes = validateCatalog().get(p.handle);
  const [input] = stageInput(p, bytes);
  assert.equal(input.filename, p.handle + '.png');
  assert.equal(input.mimeType, 'image/png');
  const target = { url: stage, resourceUrl: stage + input.filename, parameters: [] };
  await api.upload(target, bytes, input.filename, async (_, options) => {
    const file = options.body.get('file');
    assert.equal(file.name, input.filename);
    assert.equal(file.type, input.mimeType);
    assert.deepEqual(Buffer.from(await file.arrayBuffer()), bytes);
    return { ok: true };
  });
  await assert.rejects(api.upload(target, bytes, 'wrong.jpg', async () => assert.fail()), /type mismatch/);
  const modified = structuredClone(catalog);
  const image = modified.products.find(item => item.handle === p.handle).image;
  image.mimeType = 'image/jpeg';
  assert.throws(() => validateCatalog(modified), /type mismatch/);
  image.mimeType = 'image/png';
  image.sha256 = '0'.repeat(64);
  assert.throws(() => validateCatalog(modified), /checksum/);
});

test('only the exact earlier jacket revision is recognized for the existing draft', () => {
  const p = catalog.products.find(item => item.handle === 'truck-art-bomber-jacket');
  const image = { ...p.image, mimeType: 'image/jpeg',
    sha256: '959858b6c54e7c04fe716b8376a663f67bcb27f1581caf7351812c5d6e7a09a0' };
  const record = { handle: p.handle, title: p.title, marker: { value: marker({ ...p, image }) } };
  assert.equal(owned(p, record), true);
  assert.equal(previousJacketImage(p, record), true);
  assert.equal(owned({ ...p, priceUSD: '84.00' }, record), false);
  assert.equal(owned(p, { ...record, marker: { value: p.handle + ':unknown' } }), false);
});
