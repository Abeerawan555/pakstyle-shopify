'use strict';

const { catalog, marker, gid } = require('./model');
const { check } = require('./graphql');

const units = catalog.inventory.unitsPerVariant;

function stockInput(productId, ids, locationId) {
  return {
    productId,
    variants: ids.map(id => ({
      id, quantityAdjustments: [{ locationId, adjustment: units, changeFromQuantity: 0 }],
    })),
  };
}

// Each draft must be untouched or fully stocked at this location. No automatic replenishment.
async function planStock(read, mapping, locationId) {
  check(gid('Location', locationId), 'Missing inventory location');
  const ids = catalog.products.flatMap(p => Object.values(mapping[p.handle].variants));
  check(new Set(ids).size === 32 && ids.every(id => gid('ProductVariant', id)), 'Incomplete variant mapping');
  const { nodes } = await read('stock', { ids, location: locationId });
  check(nodes.length === ids.length && nodes.every(Boolean), 'Incomplete inventory response');
  const batches = [];
  for (const p of catalog.products) {
    const { productId, variants } = mapping[p.handle];
    const counts = p.variants.map(({ sku }) => {
      const v = nodes.find(row => row.id === variants[sku]);
      check(v && v.sku === sku && v.product.id === productId && v.product.status === 'DRAFT' &&
        v.product.marker?.value === marker(p) && v.inventoryItem.tracked, 'Draft inventory identity mismatch');
      const quantities = v.inventoryItem.inventoryLevel?.quantities;
      check(quantities && ['available', 'on_hand'].every(name =>
        quantities.some(q => q.name === name && q.quantity === v.inventoryQuantity)),
      'Missing inventory level, different location or reserved stock for ' + p.handle);
      return v.inventoryQuantity;
    });
    if (counts.every(n => n === units)) continue;
    check(counts.every(n => n === 0), 'Unexpected existing inventory for ' + p.handle);
    batches.push(stockInput(productId, Object.values(variants), locationId));
  }
  return batches;
}

async function applyStock(call, batches, mapping, locationId) {
  for (const input of batches) {
    const { productVariants } = await call('productVariantsBulkUpdate', input);
    check(productVariants?.length === input.variants.length &&
      input.variants.every(v => productVariants.some(result => result.id === v.id)),
    'Incomplete inventory update');
  }
  check((await planStock(call, mapping, locationId)).length === 0, 'Inventory check failed after adjustment');
}

module.exports = { stockInput, planStock, applyStock };
