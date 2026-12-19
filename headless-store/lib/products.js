import 'server-only';
import { cache } from 'react';
import { connection } from 'next/server';
import { shopifyFetch } from './shopify';
import { getPakstyleCatalog } from './queries';
import { pakstyleProducts } from './pakstyle-products';
import { handles, catalogProduct } from './catalog.mjs';

// Keep the public assortment limited to the eight PakStyle handles on this shared demo shop.
export const getCatalog = cache(async function getCatalog() {
  // Keep the fallback from becoming a permanent build-time snapshot of a draft catalog.
  await connection();
  let data;
  try {
    ({ data } = await shopifyFetch({ query: getPakstyleCatalog, variables: {} }));
  } catch {
    // A failed Storefront request can display the edit but can never enable an order.
  }
  return handles.map((handle, index) => catalogProduct(
    pakstyleProducts.find(p => p.handle === handle), data?.['p' + index]
  ));
});
