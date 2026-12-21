'use strict';

const { imageFormat } = require('./image');

const { buildClientSchema, getIntrospectionQuery, getVariableValues, parse, validate,
  specifiedRules, NoDeprecatedCustomRule } = require('graphql');

const version = '2026-10';
const catalog = require('./pakstyle.json');
const marker = 'marker: metafield(namespace: "pakstyle", key: "catalog_key") { value }';
const product = 'id title handle vendor status category { id } ' + marker;
const collection = 'id title handle productsCount { count precision } sources { __typename ... on CollectionConditionsSource { ' +
  'targetType shareable inclusion { conditions { id } } ' +
  'exclusion { conditions { id } selections(first: 1) { nodes { __typename } } } } } ' + marker;
const variant = 'id sku price selectedOptions { name value } inventoryPolicy inventoryItem { tracked }';
const page = 'pageInfo { hasNextPage endCursor }';
const queries = {
  schema: getIntrospectionQuery({ inputValueDeprecation: true }),
  shop: 'query CheckStore { shop { id plan { partnerDevelopment } currencyCode enabledPresentmentCurrencies } currentAppInstallation { accessScopes { handle } } }',
  categories: 'query Categories($ids: [ID!]!) { nodes(ids: $ids) { ... on TaxonomyCategory { id fullName isLeaf } } }',
  products: 'query Products($after: String) { products(first: 50, after: $after) { nodes { ' + product + ' } ' + page + ' } }',
  productVariants: 'query Variants($after: String) { productVariants(first: 100, after: $after) { nodes { product { id } ' + variant + ' } ' + page + ' } }',
  collections: 'query Collections($after: String) { collections(first: 50, after: $after) { nodes { ' + collection + ' } ' + page + ' } }',
  locations: 'query Locations($after: String) { locations(first: 50, after: $after) { nodes { id isActive fulfillsOnlineOrders isFulfillmentService } ' + page + ' } }',
  stock: 'query DraftStock($ids: [ID!]!, $location: ID!) { nodes(ids: $ids) { ... on ProductVariant { ' +
    'id sku inventoryQuantity product { id status ' + marker + ' } inventoryItem { tracked inventoryLevel(locationId: $location) { ' +
    'quantities(names: ["available", "on_hand"]) { name quantity } } } } } }',
  details: 'query Details($id: ID!) { product(id: $id) { collections(first: 20) { nodes { id } ' + page +
    ' } media(first: 2) { nodes { id mediaContentType status } ' + page + ' } } }',
};

// Product writes only create drafts. An empty owned collection may need its first manual source.
const mutations = {
  productVariantsBulkUpdate: 'mutation StockDraft($productId: ID!, $variants: [ProductVariantsBulkInput!]!) { ' +
    'productVariantsBulkUpdate(productId: $productId, variants: $variants, allowPartialUpdates: false) { ' +
    'productVariants { id } userErrors { field message code } } }',
  collectionUpdate: 'mutation InitializeManualSource($input: CollectionUpdateInput!) { collectionUpdate(collection: $input) { collection { ' +
    collection + ' } userErrors { field message } } }',
  collectionCreate: 'mutation NewCollection($input: CollectionCreateInput!) { collectionCreate(collection: $input) { collection { ' +
    collection + ' } userErrors { field message } } }',
  stagedUploadsCreate: 'mutation StageImage($input: [StagedUploadInput!]!) { stagedUploadsCreate(input: $input) { stagedTargets { url resourceUrl parameters { name value } } userErrors { field message } } }',
  productSet: 'mutation NewProduct($input: ProductSetInput!) { productSet(input: $input, synchronous: true) { product { ' +
    product + ' variants(first: 10) { nodes { ' + variant + ' } ' + page + ' } } userErrors { field message code } } }',
};

class CatalogError extends Error {}
function check(ok, message) {
  if (!ok) throw new CatalogError(message);
}

function validateOperations(introspection) {
  const schema = buildClientSchema(introspection);
  const operations = { ...queries, ...mutations };
  const definitions = new Map();
  for (const [name, source] of Object.entries(operations)) {
    const doc = parse(source);
    const expected = Object.hasOwn(mutations, name) ? 'mutation' : 'query';
    const ops = doc.definitions.filter(node => node.kind === 'OperationDefinition');
    const [operation] = ops;
    check(ops.length === 1 && operation.operation === expected &&
      !validate(schema, doc, [...specifiedRules, NoDeprecatedCustomRule]).length,
    'Invalid or deprecated GraphQL operation ' + name);
    definitions.set(name, operation.variableDefinitions);
  }
  check(schema.getType('CurrencyCode').getValue('USD'), 'USD missing from schema');
  return (name, variables) => {
    const result = getVariableValues(schema, definitions.get(name), variables);
    check(!result.errors, 'Invalid variables for ' + name);
  };
}

function client({ SHOP, SHOPIFY_ADMIN_ACCESS_TOKEN: token }, allowWrites = false, request = fetch) {
  check(typeof SHOP === 'string' && /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(SHOP) &&
    typeof token === 'string' && /^\S+$/.test(token), 'Invalid local Shopify credentials');
  const endpoint = 'https://' + SHOP + '/admin/api/' + version + '/graphql.json';
  return async (name, variables = {}) => {
    const write = Object.hasOwn(mutations, name);
    check(write ? allowWrites === true : Object.hasOwn(queries, name), 'Operation not allowed');
    if (name === 'productSet') {
      const { input } = variables;
      check(input.status === 'DRAFT' && !Object.hasOwn(input, 'id') &&
        [...input.variants, ...input.files].every(row => !Object.hasOwn(row, 'id')),
      'Only new drafts are allowed');
      const item = catalog.products.find(p => p.handle === input.handle);
      check(catalog.currency === 'USD' && item && /^[1-9]\d\.\d{2}$/.test(item.priceUSD) &&
        input.variants.length === item.variants.length && input.variants.every(v => v.price === item.priceUSD),
      'Unexpected USD variant price');
    }
    const query = write ? mutations[name] : queries[name];
    const response = await request(endpoint, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(60000),
      headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': token },
      body: JSON.stringify({ query, variables }),
    }).catch(() => null);
    check(response?.ok, name + ' HTTP failure ' + (response?.status ?? 'or timeout'));
    check(response.headers.get('x-shopify-api-version') === version, 'Unexpected Shopify API version');
    const body = await response.json().catch(() => null);
    check(body?.data && (!body.errors || body.errors.length === 0), name + ' GraphQL failure');
    if (!write) return body.data;
    const result = body.data[name];
    check(Array.isArray(result?.userErrors), name + ' missing payload');
    const { code, field } = result.userErrors[0] || {};
    const path = Array.isArray(field) && field.every(k => /^\w{1,32}$/.test(k)) ? field.join('.') : '';
    check(!result.userErrors.length, name + ' rejected input ' + path + (/^[A-Z_]+$/.test(code || '') ? ' ' + code : ''));
    return result;
  };
}

function checkTarget(value) {
  const url = new URL(value);
  const trusted = /^(?:shopify[-a-z0-9]*\.(?:storage\.googleapis\.com|s3\.amazonaws\.com)|[a-z0-9-]+\.shopify\.com)$/i;
  check(url.protocol === 'https:' && !url.port && !url.username && !url.password &&
    (trusted.test(url.hostname) || (url.hostname === 'storage.googleapis.com' && url.pathname.startsWith('/shopify-'))),
  'Unexpected staged upload host');
}

async function upload(target, image, filename, request = fetch) {
  checkTarget(target.url);
  checkTarget(target.resourceUrl);
  const body = new FormData();
  for (const { name, value } of target.parameters) body.append(name, value);
  const format = imageFormat(image);
  check(format && filename.endsWith(format.extension), 'Image type mismatch');
  body.append('file', new Blob([image], { type: format.mimeType }), filename);
  const response = await request(target.url, {
    method: 'POST', body, redirect: 'error', signal: AbortSignal.timeout(60000),
  }).catch(() => null);
  check(response?.ok, 'Staged image upload failed');
  return target.resourceUrl;
}

module.exports = { CatalogError, check, client, queries, mutations, upload, validateOperations, version };
