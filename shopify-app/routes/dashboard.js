const express = require('express');
const { route } = require('../lib/admin');
const queries = require('../lib/queries');

module.exports = function dashboard(admin) {
  const router = express.Router();
  router.get('/', route(async (req, res) => {
    const { shop, productsCount, currentAppInstallation } = await admin(queries.dashboard);
    const canReadOrders = currentAppInstallation.accessScopes.some(
      ({ handle }) => handle === 'read_orders' || handle === 'write_orders'
    );
    const orders = canReadOrders ? (await admin(queries.orders)).ordersCount : null;
    res.json({ kpis: {
      shop,
      orders: { totalCount: orders?.count ?? null },
      products: { totalCount: productsCount.count },
    } });
  }));
  return router;
};
