'use strict';

const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { createHash } = require('node:crypto');
const { pakstyleProducts } = require('../../headless-store/lib/pakstyle-products.js');
const { check } = require('./graphql');
const { imageFormat } = require('./image');
const catalog = require('./pakstyle.json');

const hash = value => createHash('sha256').update(value).digest('hex');
const normalize = value => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
const marker = item => item.handle + ':' + hash(JSON.stringify(item));
const metafields = item => [{
  namespace: 'pakstyle', key: 'catalog_key', type: 'single_line_text_field', value: marker(item),
}];
const gid = (kind, id) => new RegExp('^gid://shopify/' + kind + '/[1-9][0-9]*$').test(id);
const unique = keys => keys.length === new Set(keys).size;

// USD demo retail prices are explicit decimal strings. PKR is source metadata only.
function usdPrice(p) {
  check(typeof p.priceUSD === 'string' && /^[1-9]\d\.\d{2}$/.test(p.priceUSD) &&
    Number(p.priceUSD) !== p.pricePKR, 'Missing or unsafe USD demo price');
  return p.priceUSD;
}

function validateCatalog(data = catalog) {
  const { products, collections, inventory } = data;
  const handles = collections.map(c => c.handle);
  check(data.vendor === 'PakStyle' && data.currency === 'USD' && data.status === 'DRAFT' &&
    inventory.tracked === true && inventory.policy === 'DENY' && inventory.quantityName === 'available' &&
    inventory.unitsPerVariant === 10, 'Unexpected catalog defaults');
  check(collections.length === 5 && unique(handles) && collections.every(c => c.handle === normalize(c.title)),
    'Invalid collections');
  check(products.length === 8 && unique(products.map(p => p.handle)) &&
    unique(products.map(p => normalize(p.title))) &&
    unique(products.flatMap(p => p.variants.map(v => v.sku))), 'Duplicate or missing product, title or SKU');
  const images = new Map();
  for (const p of products) {
    const original = pakstyleProducts.find(item => item.handle === p.handle);
    const price = original?.priceRange.minVariantPrice;
    check(original && ['handle', 'title', 'description', 'descriptionHtml'].every(k => p[k] === original[k]) &&
      price.currencyCode === 'PKR' && Number(price.amount.replaceAll(',', '')) === p.pricePKR &&
      Number.isSafeInteger(p.pricePKR) && p.pricePKR > 0, 'Storefront product or price mismatch');
    const usd = Number(usdPrice(p));
    check(products.every(other => other.pricePKR >= p.pricePKR || Number(usdPrice(other)) < usd),
      'USD price ordering differs from original catalog');
    check(p.category.id.startsWith('gid://shopify/TaxonomyCategory/') && p.productType && p.color &&
      p.collections.length && unique(p.collections) && p.collections.every(h => handles.includes(h)) &&
      p.variants.map(v => v.size).join(',') === 'S,M,L,XL' &&
      p.variants.every(v => /^PS-[A-Z]{2}-[A-Z]{3}-(S|M|L|XL)$/.test(v.sku) && v.sku.endsWith('-' + v.size)),
    'Invalid product options, category or collection');
    check(p.image.path === original.localImage && /^\/products\/[\w-]+\.png$/.test(p.image.path) &&
      p.image.alt === original.images.edges[0].node.altText, 'Invalid image');
    const bytes = readFileSync(join(__dirname, '../../headless-store/public', p.image.path));
    const format = imageFormat(bytes);
    check(format && format.mimeType === p.image.mimeType, 'Image type mismatch');
    check(hash(bytes) === p.image.sha256, 'Image checksum mismatch');
    images.set(p.handle, bytes);
  }
  return images;
}

function collectionInput(item, productIds, emptyCollectionId) {
  const expected = catalog.products.filter(p => p.collections.includes(item.handle)).length;
  check(productIds.length === expected && expected && unique(productIds) && productIds.every(id => gid('Product', id)),
    'Incomplete membership mapping');
  const selections = productIds.map(productId => ({ productId }));
  const sources = [{ source: { title: item.title, targetType: 'PRODUCTS', inclusion: { selections } } }];
  if (emptyCollectionId) {
    check(gid('Collection', emptyCollectionId), 'Invalid collection ID');
    return { id: emptyCollectionId, sourcesToCreate: sources };
  }
  return { title: item.title, handle: item.handle, metafields: metafields(item), sources };
}

function stageInput(p, image) {
  const format = imageFormat(image);
  check(format && format.mimeType === p.image.mimeType, 'Image type mismatch');
  return [{ resource: 'IMAGE', filename: p.handle + format.extension, mimeType: format.mimeType,
    fileSize: String(image.length), httpMethod: 'POST' }];
}

function productInput(p, collectionIds, originalSource, locationId) {
  const { vendor, status, inventory } = catalog;
  const collections = p.collections.map(handle => collectionIds[handle]).filter(Boolean);
  check(collections.every(id => gid('Collection', id)), 'Missing collection ID');
  check(!locationId || gid('Location', locationId), 'Invalid location ID');
  return {
    title: p.title, handle: p.handle, descriptionHtml: p.descriptionHtml, productType: p.productType,
    category: p.category.id, vendor, status, ...(collections.length ? { collections } : {}), metafields: metafields(p),
    files: [{ originalSource, contentType: 'IMAGE', alt: p.image.alt, duplicateResolutionMode: 'APPEND_UUID' }],
    productOptions: [
      { name: 'Size', position: 1, values: p.variants.map(v => ({ name: v.size })) },
      { name: 'Color', position: 2, values: [{ name: p.color }] },
    ],
    variants: p.variants.map(v => ({
      optionValues: [{ optionName: 'Size', name: v.size }, { optionName: 'Color', name: p.color }],
      price: usdPrice(p), inventoryPolicy: inventory.policy,
      inventoryItem: { sku: v.sku, tracked: inventory.tracked },
      ...(locationId ? { inventoryQuantities: [{
        locationId, name: inventory.quantityName, quantity: inventory.unitsPerVariant,
      }] } : {}),
    })),
  };
}

// Refuse ambiguous matches, including automatic handle suffixes and renamed owned records.
function matches(item, record) {
  return normalize(record.title) === normalize(item.title) || normalize(record.handle) === item.handle ||
    new RegExp('^' + item.handle + '-[0-9]+$').test(record.handle) ||
    record.marker?.value?.startsWith(item.handle + ':');
}

// The Phase 2 draft marker includes the original JPEG digest. Recompute the
// exact earlier revision so that a price, SKU or other change still fails closed.
function previousJacketImage(item, record) {
  if (item.handle !== 'truck-art-bomber-jacket' || item.image?.sha256 !==
    'f784beccc0e7914c2215024ebb361cc9db412135afd02007e4955fe4dd671fdb') return false;
  const image = { ...item.image, mimeType: 'image/jpeg',
    sha256: '959858b6c54e7c04fe716b8376a663f67bcb27f1581caf7351812c5d6e7a09a0' };
  return record.marker?.value === marker({ ...item, image });
}

function owned(item, record) {
  return item.handle === record.handle && item.title === record.title &&
    (record.marker?.value === marker(item) || previousJacketImage(item, record));
}

function mapProduct(p, record, variants) {
  check(owned(p, record) && gid('Product', record.id) && record.vendor === catalog.vendor &&
    record.category?.id === p.category.id && record.status === catalog.status &&
    variants.length === p.variants.length && unique(variants.map(v => v.id)), 'Unexpected product');
  const ids = {};
  for (const v of p.variants) {
    const actual = variants.find(row => row.sku === v.sku);
    check(gid('ProductVariant', actual?.id) && Number(actual.price) === Number(usdPrice(p)) &&
      actual.inventoryItem?.tracked === true && actual.inventoryPolicy === catalog.inventory.policy &&
      actual.selectedOptions.length === 2 &&
      actual.selectedOptions.some(o => o.name === 'Size' && o.value === v.size) &&
      actual.selectedOptions.some(o => o.name === 'Color' && o.value === p.color), 'Unexpected variant');
    ids[v.sku] = actual.id;
  }
  return { productId: record.id, variants: ids };
}

module.exports = { catalog, hash, gid, marker, validateCatalog, collectionInput, stageInput, productInput, matches, owned, previousJacketImage, mapProduct };
