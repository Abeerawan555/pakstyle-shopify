import 'server-only';
import { createStorefrontClient } from './storefront.mjs';

export const shopifyFetch = createStorefrontClient(process.env);
