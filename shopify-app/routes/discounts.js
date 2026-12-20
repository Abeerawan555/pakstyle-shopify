const { randomBytes } = require('node:crypto');
const express = require('express');
const { route, access, collect } = require('../lib/admin');
const queries = require('../lib/queries');

module.exports = function discounts(admin) {
  const router = express.Router();
  router.get('/', route(async (req, res) => {
    const { permissions, shop } = await access(admin);
    let discounts = null;
    if (permissions.discounts) {
      const nodes = await collect(admin, queries.discounts, 'discountNodes');
      discounts = nodes.map(({ id, discount }) => ({
        id, title: discount.title, code: discount.codes?.nodes[0]?.code ?? null,
        status: discount.status, startsAt: discount.startsAt, endsAt: discount.endsAt,
      }));
    }
    res.json({ shop, discounts, permissions, access: res.locals.access });
  }));

  router.post('/generate', route(async (req, res) => {
    const { prefix, type, value } = req.body || {};
    if (typeof prefix !== 'string' || !/^[A-Za-z0-9-]{1,20}$/.test(prefix) ||
        !['percentage', 'fixed_amount'].includes(type) ||
        !['string', 'number'].includes(typeof value) || !/^\d{1,6}(\.\d{1,2})?$/.test(value) ||
        Number(value) <= 0 || (type === 'percentage' && Number(value) > 100)) {
      return res.status(400).json({ error: 'Invalid discount settings.' });
    }
    await access(admin, 'createDiscount');
    const code = prefix.toUpperCase() + '-' + randomBytes(6).toString('hex').toUpperCase();
    const input = {
      code, title: code, startsAt: new Date().toISOString(),
      context: { all: 'ALL' },
      customerGets: {
        items: { all: true },
        value: type === 'percentage'
          ? { percentage: Number(value) / 100 }
          : { discountAmount: { amount: String(value), appliesOnEachItem: false } },
      },
    };
    const { discountCodeBasicCreate } = await admin(queries.discount, { input });
    if (!discountCodeBasicCreate.codeDiscountNode) throw new Error('Discount failed.');
    res.json({ discountCode: { code } });
  }));
  return router;
};
