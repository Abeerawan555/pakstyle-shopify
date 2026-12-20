const express = require('express');
const { route, access } = require('../lib/admin');
const { catalog } = require('../lib/catalog');
const queries = require('../lib/queries');

module.exports = function dashboard(admin) {
  const router = express.Router();
  router.get('/', route(async (req, res) => {
    const { shop, permissions } = await access(admin);
    const data = permissions.products ? await catalog(admin) : { products: null, inventoryAvailable: false };
    let orders;
    if (permissions.orders) {
      try {
        orders = (await admin(queries.orders)).ordersCount;
      } catch {
        // Optional order access must not block the catalog.
      }
    }
    res.json({
      ...data, permissions, access: res.locals.access,
      kpis: {
        shop,
        orders: { totalCount: orders?.count ?? null, precision: orders?.precision },
        products: { totalCount: data.products?.length ?? null },
      },
    });
  }));
  return router;
};
