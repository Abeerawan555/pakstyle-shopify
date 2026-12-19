const express = require('express');
const { route } = require('../lib/admin');
const queries = require('../lib/queries');

module.exports = function products(admin) {
  const router = express.Router();
  router.post('/bulk-tag', route(async (req, res) => {
    const { productIds, tag } = req.body || {};
    if (!Array.isArray(productIds) || !productIds.length || productIds.length > 50 ||
        !productIds.every(id => typeof id === 'string' && /^(?:gid:\/\/shopify\/Product\/)?[1-9]\d{0,19}$/.test(id)) ||
        typeof tag !== 'string' || !tag.trim() || tag.length > 100 || /[,\x00-\x1f]/.test(tag)) {
      return res.status(400).json({ error: 'Supply up to 50 product IDs and a single tag.' });
    }

    const ids = new Set(productIds.map(id => id.startsWith('gid:') ? id : 'gid://shopify/Product/' + id));
    const results = [];
    for (const id of ids) {
      try {
        const { tagsAdd } = await admin(queries.tag, { id, tags: [tag.trim()] });
        results.push({ id, ok: tagsAdd.node?.id === id });
      } catch {
        results.push({ id, ok: false });
      }
    }
    res.status(results.every(result => result.ok) ? 200 : 502).json({ results });
  }));

  router.get('/low-stock', route(async (req, res) => {
    const input = req.query.threshold ?? '5';
    if (typeof input !== 'string' || !/^\d{1,6}$/.test(input)) {
      return res.status(400).json({ error: 'Invalid stock threshold.' });
    }
    const { products } = await admin(queries.stock, { first: 50 });
    const lowStock = [];
    for (const { id, title, variants } of products.nodes) {
      const lowVariants = variants.nodes.filter(v =>
        Number.isInteger(v.inventoryQuantity) && v.inventoryQuantity <= Number(input)
      );
      if (lowVariants.length) lowStock.push({ id, title, lowVariants });
    }
    res.json({ lowStock });
  }));
  return router;
};
