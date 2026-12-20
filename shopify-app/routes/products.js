const express = require('express');
const { route, access } = require('../lib/admin');
const { catalog } = require('../lib/catalog');
const queries = require('../lib/queries');

module.exports = function products(admin) {
  const router = express.Router();
  router.post('/bulk-tag', route(async (req, res) => {
    const { productIds, tag, action = 'add' } = req.body || {};
    if (!Array.isArray(productIds) || !productIds.length || productIds.length > 50 ||
        !productIds.every(id => typeof id === 'string' && /^(?:gid:\/\/shopify\/Product\/)?[1-9]\d{0,19}$/.test(id)) ||
        !['add', 'remove'].includes(action) ||
        typeof tag !== 'string' || !tag.trim() || tag.length > 100 || /[,\x00-\x1f\x7f]/.test(tag)) {
      return res.status(400).json({ error: 'Supply up to 50 product IDs and a single tag.' });
    }

    await access(admin, 'tags');
    const ids = new Set(productIds.map(id => id.startsWith('gid:') ? id : 'gid://shopify/Product/' + id));
    const results = [];
    for (const id of ids) {
      try {
        const data = await admin(action === 'add' ? queries.tag : queries.untag, { id, tags: [tag.trim()] });
        const result = action === 'add' ? data.tagsAdd : data.tagsRemove;
        results.push({ id, ok: result?.node?.id === id });
      } catch (error) {
        results.push({ id, ok: false });
        if (error.status !== 422) break;
      }
    }
    const complete = results.length === ids.size && results.every(result => result.ok);
    res.status(complete ? 200 : 207).json({ results, complete });
  }));

  router.get('/low-stock', route(async (req, res) => {
    const input = req.query.threshold ?? '5';
    if (typeof input !== 'string' || !/^\d{1,6}$/.test(input)) {
      return res.status(400).json({ error: 'Invalid stock threshold.' });
    }
    await access(admin, 'products');
    const { products, inventoryAvailable } = await catalog(admin);
    if (!inventoryAvailable) return res.status(403).json({ error: 'Shopify inventory access is unavailable.' });
    const lowStock = [];
    for (const { id, title, variants } of products) {
      const lowVariants = variants.filter(v => v.quantity !== null && v.quantity <= Number(input))
        .map(v => ({ ...v, inventoryQuantity: v.quantity }));
      if (lowVariants.length) lowStock.push({ id, title, lowVariants });
    }
    res.json({ lowStock });
  }));
  return router;
};
