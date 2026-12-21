'use strict';

const graphql = require('./graphql');
const { stockInput, planStock, applyStock } = require('./stock');
const { CatalogError, check, upload, version, queries, mutations } = graphql;
const { catalog, hash, gid, validateCatalog, collectionInput, stageInput, productInput, matches, owned, previousJacketImage, mapProduct } = require('./model');

async function pages(call, name) {
  const rows = [];
  const seen = new Set();
  let after = null;
  do {
    const connection = (await call(name, { after }))[name];
    check(Array.isArray(connection?.nodes) && typeof connection.pageInfo?.hasNextPage === 'boolean',
      'Incomplete page for ' + name);
    rows.push(...connection.nodes);
    if (!connection.pageInfo.hasNextPage) break;
    after = connection.pageInfo.endCursor;
    check(after && !seen.has(after), 'Invalid cursor for ' + name);
    seen.add(after);
  } while (after);
  return rows;
}

function manualCollection(found) {
  const [source] = found.sources;
  return found.sources.length === 1 && source.__typename === 'CollectionConditionsSource' &&
    source.targetType === 'PRODUCTS' && source.shareable === false && source.inclusion.conditions.length === 0 &&
    (!source.exclusion || (!source.exclusion.conditions.length && !source.exclusion.selections.nodes.length));
}

function checkCollection(item, found) {
  check(owned(item, found) && gid('Collection', found.id) && manualCollection(found),
    'Collection ownership or type mismatch');
  return found.id;
}

async function verifyDetails(call, p, id, collectionIds) {
  const { product } = await call('details', { id });
  const { collections, media } = product;
  check(!collections.pageInfo.hasNextPage && p.collections.every(h => !collectionIds[h] ||
    collections.nodes.some(c => c.id === collectionIds[h])), 'Missing collection membership');
  const [image] = media.nodes;
  check(media.nodes.length === 1 && !media.pageInfo.hasNextPage && image.mediaContentType === 'IMAGE' &&
    ['READY', 'PROCESSING', 'UPLOADED'].includes(image.status), 'Missing or failed image');
  return image.status;
}

// Validate all candidate payloads locally, including stock, even if this store cannot accept them.
// These stand-ins never flow into the plan, mapping or mutation transport.
function simulate(validate, images, withStock) {
  validate('productVariantsBulkUpdate', stockInput('gid://shopify/Product/1',
    ['gid://shopify/ProductVariant/1'], 'gid://shopify/Location/1'));
  const ids = {};
  for (const [index, item] of catalog.collections.entries()) {
    const products = catalog.products.filter(p => p.collections.includes(item.handle))
      .map((_, i) => 'gid://shopify/Product/' + (i + 1));
    validate('collectionCreate', { input: collectionInput(item, products) });
    ids[item.handle] = 'gid://shopify/Collection/' + (index + 1);
    validate('collectionUpdate', { input: collectionInput(item, products, ids[item.handle]) });
  }
  for (const p of catalog.products) {
    const stage = stageInput(p, images.get(p.handle));
    validate('stagedUploadsCreate', { input: stage });
    const input = productInput(p, ids, 'https://example.invalid/' + stage[0].filename,
      withStock ? 'gid://shopify/Location/1' : null);
    validate('productSet', { input });
  }
}

async function prepare(call, { noStock = false, locationId = null, stockDrafts = false } = {}) {
  check(!locationId || (!noStock && gid('Location', locationId)), 'Invalid inventory options');
  check(!stockDrafts || (locationId && !noStock), 'Existing drafts require a stock location');
  const images = validateCatalog();
  const validate = graphql.validateOperations(await call('schema'));
  simulate(validate, images, !noStock);
  const read = (name, variables = {}) => {
    check(Object.hasOwn(queries, name), 'Read expected');
    validate(name, variables);
    return call(name, variables);
  };
  const { shop, currentAppInstallation } = await read('shop');
  check(gid('Shop', shop.id), 'Missing store identity');
  const granted = new Set(currentAppInstallation.accessScopes.map(s => s.handle));
  const scopes = Object.fromEntries(['read_products', 'write_products', 'read_locations',
    'read_inventory', 'write_inventory', 'read_files', 'write_files', 'read_publications',
    'write_publications', 'read_markets'].map(scope => [scope, granted.has(scope)]));
  const blockers = [];
  if (!shop.plan.partnerDevelopment) blockers.push('Development store required');
  if (shop.currencyCode !== catalog.currency) blockers.push('Base currency must match USD input');
  if (!scopes.write_products) blockers.push('Missing write_products');
  if (!noStock) {
    if (stockDrafts && !scopes.read_inventory && !scopes.write_inventory) blockers.push('Missing read_inventory');
    if (!scopes.read_locations) blockers.push('Missing read_locations for stock validation');
    if (!locationId) blockers.push('No approved demo location selected');
    if (scopes.read_locations) {
      const locations = await pages(read, 'locations');
      if (locationId && !locations.some(l => l.id === locationId && l.isActive &&
        l.fulfillsOnlineOrders && l.isFulfillmentService === false)) blockers.push('Ineligible inventory location');
    }
  }
  const { nodes } = await read('categories', { ids: catalog.products.map(p => p.category.id) });
  const categoriesVerified = catalog.products.filter(p => nodes.some(n =>
    n?.id === p.category.id && n.isLeaf && n.fullName === p.category.fullName)).length;
  if (categoriesVerified !== catalog.products.length) blockers.push('Invalid or changed taxonomy');
  const products = await pages(read, 'products');
  const variants = await pages(read, 'productVariants');
  const collections = await pages(read, 'collections');
  check(products.every(p => gid('Product', p.id) && p.handle && p.title) &&
    variants.every(v => gid('ProductVariant', v.id) && gid('Product', v.product?.id)) &&
    collections.every(c => gid('Collection', c.id) && c.handle && c.title), 'Incomplete catalog scan');
  const collectionIds = {};
  const emptyIds = {};
  const mapping = {};
  const media = {};
  const previousImages = [];
  const create = { collections: [], manualSources: [], products: [], variants: 0, images: 0, memberships: 0, units: 0 };

  for (const item of catalog.collections) {
    const hits = collections.filter(c => matches(item, c));
    if (!hits.length) {
      create.collections.push(item.handle);
    } else if (hits.length === 1 && owned(item, hits[0]) && manualCollection(hits[0])) {
      collectionIds[item.handle] = checkCollection(item, hits[0]);
    } else if (hits.length === 1 && owned(item, hits[0]) && hits[0].sources.length === 0 &&
      hits[0].productsCount?.precision === 'EXACT' && hits[0].productsCount.count === 0) {
      emptyIds[item.handle] = hits[0].id;
      create.manualSources.push(item.handle);
    } else {
      blockers.push('Collection conflict ' + item.handle);
    }
  }
  for (const p of catalog.products) {
    const hits = products.filter(row => matches(p, row));
    const skus = new Set(p.variants.map(v => v.sku));
    const matchingSKUs = variants.filter(v => skus.has(v.sku?.trim().toUpperCase()));
    mapping[p.handle] = { productId: null, variants: Object.fromEntries([...skus].map(sku => [sku, null])) };
    if (!hits.length && !matchingSKUs.length) {
      create.products.push(p.handle);
      create.variants += p.variants.length;
      create.images++;
      create.memberships += p.collections.length;
      continue;
    }
    if (hits.length !== 1 || matchingSKUs.some(v => v.product.id !== hits[0].id)) {
      blockers.push('Duplicate product or SKU ' + p.handle);
      continue;
    }
    const [record] = hits;
    try {
      const ids = mapProduct(p, record, variants.filter(v => v.product.id === record.id));
      if (previousJacketImage(p, record)) previousImages.push(p.handle);
      media[p.handle] = await verifyDetails(read, p, record.id, collectionIds);
      create.memberships += p.collections.filter(h => !collectionIds[h]).length;
      mapping[p.handle] = ids;
    } catch (error) {
      if (!(error instanceof CatalogError)) throw error;
      blockers.push('Review existing product ' + p.handle + ' (' + error.message + ')');
    }
  }
  create.units = noStock ? 0 : create.variants * catalog.inventory.unitsPerVariant;
  let batches = [];
  if (stockDrafts) {
    if (create.products.length || create.collections.length || create.manualSources.length ||
      catalog.products.some(p => media[p.handle] !== 'READY')) {
      blockers.push('Complete and verify all eight drafts before assigning inventory');
    }
    if (!blockers.length) {
      batches = await planStock(read, mapping, locationId);
      for (const batch of batches) validate('productVariantsBulkUpdate', batch);
    }
  }
  const report = {
    version, development: shop.plan.partnerDevelopment, baseCurrency: shop.currencyCode,
    pricesUSD: Object.fromEntries(catalog.products.map(p => [p.handle, p.priceUSD])), scopes, categoriesVerified,
    operationsValidated: Object.keys(queries).length + Object.keys(mutations).length,
    scanned: { products: products.length, variants: variants.length, collections: collections.length },
    create, blockers, mapping, media, previousImages, collectionIds,
    ...(stockDrafts ? { unitsToAssign: batches.reduce((sum, batch) =>
      sum + batch.variants.length * catalog.inventory.unitsPerVariant, 0) } : {}),
  };
  if (!blockers.length) {
    report.confirmation = hash(JSON.stringify({ shop: shop.id, catalog, noStock, locationId, stockDrafts,
      batches, create, collectionIds, emptyIds, mapping }));
  }
  return { report, images, validate, collectionIds, emptyIds, locationId, batches };
}

async function run(call, options, save, sendImage = upload) {
  const { report, images, validate, collectionIds, emptyIds, locationId, batches } = await prepare(call, options);
  if (!options.apply) {
    save(report);
    return report;
  }
  check(!report.blockers.length && report.confirmation && options.confirm === report.confirmation,
    'Blocked or stale plan. Review a fresh dry run before applying');
  delete report.confirmation;
  if (options.stockDrafts) {
    await applyStock(call, batches, report.mapping, locationId);
    report.stockVerified = true;
    save(report);
    return report;
  }
  const write = (name, input) => {
    validate(name, { input });
    return call(name, { input });
  };
  // Stop at the first failure. Never retry a write with an ambiguous result.
  const pending = catalog.products.filter(p => report.create.products.includes(p.handle));
  const stageImage = async p => {
    const image = images.get(p.handle);
    const input = stageInput(p, image);
    const { stagedTargets } = await write('stagedUploadsCreate', input);
    check(stagedTargets?.length === 1, 'Missing image target');
    return sendImage(stagedTargets[0], image, input[0].filename);
  };
  for (const p of pending) {
    const source = await stageImage(p);
    const { product } = await write('productSet', productInput(p, collectionIds, source, locationId));
    check(product && product.variants.pageInfo.hasNextPage === false, 'Incomplete product response');
    report.mapping[p.handle] = mapProduct(p, product, product.variants.nodes);
    save(report);
  }
  // Initialize each manual source with actual Shopify IDs. Empty selections are rejected.
  for (const item of catalog.collections.filter(c => !collectionIds[c.handle])) {
    const id = emptyIds[item.handle];
    const productIds = catalog.products.filter(p => p.collections.includes(item.handle))
      .map(p => report.mapping[p.handle].productId);
    const input = collectionInput(item, productIds, id);
    const { collection } = await write(id ? 'collectionUpdate' : 'collectionCreate', input);
    const actual = checkCollection(item, collection);
    check(!id || actual === id, 'Unexpected collection after source initialization');
    collectionIds[item.handle] = actual;
  }
  if (pending.length || report.create.collections.length || report.create.manualSources.length) {
    for (const p of catalog.products) {
      report.media[p.handle] = await verifyDetails(call, p, report.mapping[p.handle].productId, collectionIds);
    }
  }
  save(report);
  return report;
}

module.exports = { pages, prepare, run };
