const queries = require('./queries');
const { collect } = require('./admin');

async function catalog(admin) {
  const rows = await collect(admin, queries.products, 'products');
  const products = new Map(rows.map(({ featuredMedia, ...p }) => {
    const url = featuredMedia?.preview?.image?.url;
    const image = typeof url === 'string' && url.startsWith('https://cdn.shopify.com/') ? url : null;
    return [p.id, { ...p, image, variants: [] }];
  }));
  let variants;
  let inventoryAvailable = true;
  try {
    variants = await collect(admin, queries.stock, 'productVariants', { inventory: true });
  } catch (error) {
    if (error.status !== 403) throw error;
    inventoryAvailable = false;
    variants = await collect(admin, queries.stock, 'productVariants', { inventory: false });
  }
  for (const { product, inventoryItem, inventoryQuantity, ...v } of variants) {
    const parent = products.get(product.id);
    if (!parent) throw new Error('Catalog changed during load.');
    const tracked = inventoryAvailable ? inventoryItem?.tracked ?? null : null;
    const quantity = tracked === true && Number.isSafeInteger(inventoryQuantity) ? inventoryQuantity : null;
    parent.variants.push({ ...v, tracked, quantity });
  }
  return { products: [...products.values()], inventoryAvailable };
}

module.exports = { catalog };
