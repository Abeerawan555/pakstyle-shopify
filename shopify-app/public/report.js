'use strict';

function stockLevel(variant, threshold) {
  if (variant.tracked === false) return 'untracked';
  if (variant.tracked !== true || !Number.isSafeInteger(variant.quantity)) return 'unknown';
  if (variant.quantity <= 0) return 'out';
  return variant.quantity <= threshold ? 'low' : 'healthy';
}

function csvCell(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  let text = String(value ?? '');
  // Quote fields and stop spreadsheet programs evaluating user-supplied formulas.
  if (/^[\s\u0000-\u001f]*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

function inventoryCsv(rows, threshold, currency) {
  const header = ['Product', 'Handle', 'Status', 'Vendor', 'Type', 'Tags', 'Variant', 'SKU', 'Price',
    'Currency', 'Tracked', 'Quantity', 'Stock level', 'Threshold'];
  const values = rows.map(({ product: p, variant: v }) => [
    p.title, p.handle, p.status, p.vendor, p.productType, p.tags.join(', '), v?.title, v?.sku,
    v?.price, currency, v?.tracked, v?.quantity, v ? stockLevel(v, threshold) : '', threshold,
  ]);
  return '\ufeff' + [header, ...values].map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

if (typeof module !== 'undefined') module.exports = { stockLevel, inventoryCsv };
