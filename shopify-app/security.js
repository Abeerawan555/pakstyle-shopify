const { createHash, timingSafeEqual } = require('node:crypto');

function readConfig(env) {
  const { SHOP: shop, SHOPIFY_ADMIN_ACCESS_TOKEN: token, ADMIN_USERNAME: username,
    ADMIN_PASSWORD: password, ADMIN_ROLE: role = 'viewer' } = env;
  const port = Number(env.PORT || 3001);
  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(shop) ||
      !/^shpat_[\w-]{20,}$/.test(token) ||
      !username || !/^[\w.-]{1,64}$/.test(username) ||
      !password || !/^[!-~]{24,256}$/.test(password) || password === token ||
      !['viewer', 'operator'].includes(role) ||
      !['true', 'false'].includes(env.ADMIN_WRITES_ENABLED ?? 'false') ||
      !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Invalid local admin configuration.');
  }
  return { shop, token, username, password, role, port, writes: env.ADMIN_WRITES_ENABLED === 'true' };
}

function digest(value) {
  return createHash('sha256').update(value).digest();
}

function protectLocalAdmin({ username, password, role, writes }) {
  const expected = digest('Basic ' + Buffer.from(username + ':' + password).toString('base64'));
  let failures = 0;
  let resetAt = 0;

  return (req, res, next) => {
    res.set({
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'self'; img-src 'self' https://cdn.shopify.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      'Cross-Origin-Resource-Policy': 'same-origin',
    });

    const host = req.get('host');
    const port = req.socket.localPort;
    const localHosts = ['127.0.0.1:' + port, 'localhost:' + port];
    const origin = req.get('origin');
    const write = !['GET', 'HEAD'].includes(req.method);
    if (req.socket.remoteAddress !== '127.0.0.1' || !localHosts.includes(host) ||
        ((write || origin) && origin !== 'http://' + host) ||
        req.get('sec-fetch-site') === 'cross-site') {
      return res.status(403).json({ error: 'Local access only.' });
    }

    const now = Date.now();
    if (now >= resetAt) {
      failures = 0;
      resetAt = now + 60000;
    }
    if (failures >= 20) return res.status(429).json({ error: 'Please try again later.' });
    if (!timingSafeEqual(digest(req.get('authorization') || ''), expected)) {
      failures++;
      res.set('WWW-Authenticate', 'Basic realm="PakStyle local admin", charset="UTF-8"');
      return res.status(401).json({ error: 'Authentication required.' });
    }

    if (write && (role !== 'operator' || req.method !== 'POST')) {
      return res.status(403).json({ error: 'Insufficient permissions.' });
    }
    if (write && !req.is('application/json')) {
      return res.status(415).json({ error: 'JSON required.' });
    }
    res.locals.access = { role, writes: role === 'operator' && writes };
    if (write && !res.locals.access.writes) {
      return res.status(403).json({ error: 'Shopify writes are disabled on this server.' });
    }
    next();
  };
}

module.exports = { readConfig, protectLocalAdmin };
