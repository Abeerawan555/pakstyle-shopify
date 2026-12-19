export class StorefrontError extends Error {
  constructor(code) {
    // Only internal codes cross the service boundary. Shopify messages can include IDs or input.
    super('Shopify request failed.');
    this.code = code;
  }
}

export function createStorefrontClient(env, request = fetch) {
  return async function shopifyFetch({ query, variables }) {
    const domain = env.SHOPIFY_STORE_DOMAIN;
    const token = env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;
    if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(domain) ||
        !token || !/^[\w-]{20,128}$/.test(token) || /^shp[a-z]+_/i.test(token) ||
        token === env.SHOPIFY_ADMIN_ACCESS_TOKEN) {
      throw new StorefrontError('CONFIG');
    }

    let body;
    try {
      const response = await request('https://' + domain + '/api/2026-10/graphql.json', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Storefront-Access-Token': token,
        },
        body: JSON.stringify({ query, variables }),
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new StorefrontError('HTTP');
      body = await response.json();
    } catch (error) {
      if (error instanceof StorefrontError) throw error;
      throw new StorefrontError('TRANSPORT');
    }

    if (body?.errors?.length) throw new StorefrontError('GRAPHQL');
    if (!body?.data || typeof body.data !== 'object') throw new StorefrontError('RESPONSE');
    for (const payload of Object.values(body.data)) {
      if (payload?.userErrors?.length) throw new StorefrontError('USER');
    }
    return { data: body.data };
  };
}
