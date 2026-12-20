'use strict';

(() => {
  const { $, el, icon, link, badge, table, empty, number, levels, productName, cutoff, state, setExport } = Admin;
  const inventory = () => '/products?view=inventory&threshold=' + state.threshold;
  function metric(href, name, value, glyph, caption, tone = '') {
    const a = link(href, el('div', '', el('span', 'tile ' + tone, icon(glyph)), name),
      el('strong', '', number(value)), el('small', '', caption));
    a.className = 'card metric';
    return a;
  }
  function stockChart(counts, total) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 120 120');
    svg.setAttribute('aria-hidden', 'true');
    let start = 0;
    const legend = el('div', 'legend');
    for (const [key, value] of Object.entries(counts)) {
      if (!value && key === 'unknown') continue;
      if (value) {
        const portion = value / total * 100;
        const ring = document.createElementNS(ns, 'circle');
        for (const [attr, val] of Object.entries({ cx: 60, cy: 60, r: 51, class: key,
          pathLength: 100, 'stroke-dasharray': Math.max(0.1, portion - (portion < 100 ? 0.6 : 0)) + ' 100',
          'stroke-dashoffset': -start })) ring.setAttribute(attr, val);
        svg.append(ring);
        start += portion;
      }
      legend.append(link(inventory() + '&level=' + key, el('i', key), levels[key], el('strong', '', number(value))));
    }
    return el('div', 'chart', el('div', 'donut', svg, el('div', '', el('strong', '', number(total)), 'Variants')), legend);
  }

  Admin.start(data => {
    const { products, variants, inventoryAvailable, permissions, kpis } = data;
    const alerts = inventory() + '&level=alerts';
    const counts = { healthy: 0, low: 0, out: 0, untracked: 0, unknown: 0 };
    let units = 0;
    const low = [];
    for (const row of variants) {
      const level = stockLevel(row.variant, state.threshold);
      counts[level]++;
      if (level === 'out' || level === 'low') low.push(row);
      if (row.variant.quantity !== null) units += row.variant.quantity;
    }
    const measured = variants.length - counts.untracked - counts.unknown;
    const active = products.filter(p => p.status === 'ACTIVE').length;
    const trackedLabel = measured ? number(measured) + ' variants reporting' : 'No reported quantities';
    $('metrics').replaceChildren(
      metric('/products', 'Products', products.length, 'bag', active + ' active'),
      metric(inventory(), 'Variants', variants.length, 'layers', 'Across all products', 'purple'),
      metric(inventory(), 'Stock units', measured ? units : null, 'box', trackedLabel, 'green'),
      metric(alerts, 'Stock alerts', measured ? low.length : null, 'alert',
        measured ? counts.out + ' out of stock' : 'No reported quantities', 'orange')
    );
    low.sort((a, b) => a.variant.quantity - b.variant.quantity);
    const rows = low.slice(0, 5).map(({ product, variant }) => [
      productName(product, variant.title === 'Default Title' ? variant.sku : variant.title),
      number(variant.quantity), badge(variant.quantity > 0 ? 'Low stock' : 'Out of stock', variant.quantity > 0 ? 'low' : 'out'),
    ]);
    const all = link(alerts, 'View all alerts', icon('right'));
    all.className = 'link';
    $('attention').replaceChildren(el('div', 'section-head', el('h2', '', 'Stock alerts'), cutoff),
      rows.length ? table(['Product / Variant', 'Quantity', 'Status'], rows) :
        empty(measured ? 'No stock alerts' : 'Stock unavailable', measured ? 'No reported quantities are at or below the threshold.' : trackedLabel, 'box'),
      el('footer', '', measured ? 'Showing ' + rows.length + ' of ' + low.length : trackedLabel, all));
    $('health').replaceChildren(el('div', 'section-head', el('h2', '', 'Inventory breakdown')),
      inventoryAvailable && variants.length ? stockChart(counts, variants.length) : empty('No inventory data', 'Stock breakdown unavailable.', 'box'));
    const orders = kpis.orders;
    const flags = [
      ['Product catalog', 'read_products', permissions.products],
      ['Product tagging', 'write_products', permissions.tags],
      ['Discount codes', 'read_discounts', permissions.discounts],
      ['Create discounts', 'write_discounts', permissions.createDiscount],
      ['Order count', 'read_orders', permissions.orders],
    ];
    const rights = flags.map(([name, scope, allowed]) => {
      const text = name === 'Order count' ? (orders.totalCount == null ? 'Unavailable' :
        number(orders.totalCount) + (orders.precision === 'AT_LEAST' ? '+' : '') + ' visible') : 'Granted';
      return el('div', '', el('strong', '', name), el('small', '', scope), badge(allowed ? text : 'Missing', allowed ? 'healthy' : 'unknown'));
    });
    $('access').replaceChildren(el('div', 'section-head', el('h2', '', 'Shopify permissions'),
      badge(data.access.writes ? 'Operator writes enabled' : 'Preview only', 'unknown')), el('div', 'rights', ...rights));
    setExport(variants);
  });
})();
