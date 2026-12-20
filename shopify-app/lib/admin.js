const fetch = require('node-fetch');
const queries = require('./queries');

// Only static, locally defined messages may cross the HTTP boundary.
class AdminError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function createAdminClient({ shop, token, role, writes }, request = fetch) {
  const url = 'https://' + shop + '/admin/api/2026-10/graphql.json';
  return async (query, variables = {}) => {
    if (!/^\s*query\b/.test(query) && !(writes && role === 'operator')) {
      throw new AdminError(403, 'Shopify writes are disabled.');
    }
    let response;
    try {
      response = await request(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': token },
        body: JSON.stringify({ query, variables }),
        redirect: 'error',
        signal: AbortSignal.timeout(12000),
      });
    } catch {
      throw new AdminError(503, 'Shopify could not be reached. Check the connection and refresh.');
    }
    if (response.status === 401) throw new AdminError(502, 'Shopify authentication failed. Check the local configuration.');
    const { data, errors } = response.ok ? await response.json() : {};
    const codes = errors?.map(e => e.extensions?.code) || [];
    if (response.status === 429 || codes.includes('THROTTLED')) {
      throw new AdminError(429, 'Shopify is busy. Wait a moment before retrying.');
    }
    if (response.status === 403 || codes.includes('ACCESS_DENIED')) {
      throw new AdminError(403, 'Shopify does not permit this operation with the current permissions.');
    }
    if (!data || errors?.length) throw new AdminError(502, 'Shopify could not load this data. Try refreshing.');
    if (Object.values(data).some(value => value?.userErrors?.length)) {
      throw new AdminError(422, 'Shopify rejected these changes. Review the values before retrying.');
    }
    return data;
  };
}

async function access(admin, required) {
  const { shop, currentAppInstallation } = await admin(queries.dashboard);
  const scopes = new Set(currentAppInstallation.accessScopes.map(scope => scope.handle));
  const can = resource => scopes.has('read_' + resource) || scopes.has('write_' + resource);
  const permissions = {
    products: can('products'), tags: scopes.has('write_products'),
    orders: can('orders'), discounts: can('discounts'), createDiscount: scopes.has('write_discounts'),
  };
  if (required && !permissions[required]) throw new AdminError(403, 'Missing Shopify permission for this feature.');
  return { shop, permissions };
}

// Never present an incomplete page as a store total or a complete CSV.
async function collect(admin, query, key, variables = {}) {
  const rows = [];
  const cursors = new Set();
  let after = null;
  for (;;) {
    const { nodes, pageInfo } = (await admin(query, { ...variables, after }))[key];
    if (!Array.isArray(nodes) || typeof pageInfo?.hasNextPage !== 'boolean') throw new Error('Invalid page.');
    rows.push(...nodes);
    if (!pageInfo.hasNextPage) return rows;
    after = pageInfo.endCursor;
    if (!after || cursors.has(after) || rows.length >= 25000) {
      throw new AdminError(502, 'Unable to load a complete list. Refresh before exporting.');
    }
    cursors.add(after);
  }
}

// Express 4 does not forward rejected route promises automatically.
function route(handler) {
  return (req, res, next) => handler(req, res).catch(next);
}

module.exports = { createAdminClient, route, AdminError, access, collect };
