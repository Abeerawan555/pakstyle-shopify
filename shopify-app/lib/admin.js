const fetch = require('node-fetch');

function createAdminClient({ shop, token }, request = fetch) {
  const url = 'https://' + shop + '/admin/api/2026-10/graphql.json';
  return async (query, variables = {}) => {
    const res = await request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': token },
      body: JSON.stringify({ query, variables }),
      redirect: 'error',
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) throw new Error('Admin service unavailable.');
    const { data, errors } = await res.json();
    if (!data || errors?.length || Object.values(data).some(item => item?.userErrors?.length)) {
      throw new Error('Admin operation failed.');
    }
    return data;
  };
}

// Express 4 does not forward rejected route promises automatically.
function route(handler) {
  return (req, res, next) => handler(req, res).catch(next);
}

module.exports = { createAdminClient, route };
