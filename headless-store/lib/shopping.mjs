import { handles, sizes } from './catalog.mjs';

// Persist only a preview handle, size and quantity. Price and eligibility always
// come from the catalog. No Shopify merchandise or cart IDs are used here.
export const MAX_DEMO_QTY = 99;
const valid = (items, handle, size) => sizes.includes(size) &&
  items.some(item => item.handle === handle && item.preview && item.currency === 'USD');

export function restoreBag(raw, items) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const result = [];
  for (const row of raw) {
    if (!row || !valid(items, row.handle, row.size)) continue;
    const { handle, size, quantity } = row;
    const key = handle + '/' + size;
    if (seen.has(key) || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_DEMO_QTY) continue;
    result.push({ handle, size, quantity });
    seen.add(key);
  }
  return result;
}

export function changeBag(lines, items, handle, size, quantity) {
  if (!valid(items, handle, size) || !Number.isInteger(quantity) || quantity < 0 || quantity > MAX_DEMO_QTY) return lines;
  const match = row => row.handle === handle && row.size === size;
  if (!quantity) return lines.filter(row => !match(row));
  if (lines.some(match)) return lines.map(row => match(row) ? { ...row, quantity } : row);
  return [...lines, { handle, size, quantity }];
}

export function demoTotals(lines, items) {
  const rows = restoreBag(lines, items).map(line => {
    const item = items.find(p => p.handle === line.handle);
    return { ...line, item, cents: Math.round(Number(item.price) * 100) * line.quantity };
  });
  return { rows, count: rows.reduce((n, row) => n + row.quantity, 0),
    subtotal: rows.reduce((n, row) => n + row.cents, 0) };
}

export function recentHandles(values) {
  return [...new Set(Array.isArray(values) ? values.filter(h => handles.includes(h)) : [])].slice(0, 8);
}

export function refine(items, filters) {
  const { groups, selected, min, max } = filters;
  return items.filter(item => {
    if (groups.length && !groups.some(group => item.groups.includes(group))) return false;
    const options = item.preview ? sizes.map(size => ({ size, amount: item.price })) : item.variants;
    return options.some(v => (!selected.length || selected.includes(v.size)) &&
      (min === '' || Number(v.amount) >= Number(min)) && (max === '' || Number(v.amount) <= Number(max)));
  });
}

const bomber = 'truck-art-bomber-jacket', tee = 'calligraphy-art-graphic-tee', joggers = 'geometric-art-joggers';
const white = 'classic-white-kurta-pajama', navy = 'royal-navy-shalwar-kameez', vest = 'heritage-embroidered-waistcoat';
const hoodie = 'truck-art-streetwear-hoodie', polo = 'heritage-crest-polo';
const looks = {
  [bomber]: [tee, joggers], [tee]: [bomber, joggers], [joggers]: [tee, bomber],
  [polo]: [joggers, bomber], [hoodie]: [joggers], [white]: [vest], [navy]: [vest], [vest]: [white, navy],
};
export function recommendations(items, current) {
  const look = (looks[current.handle] || []).map(handle => items.find(p => p.handle === handle)).filter(Boolean);
  const score = item => item.groups.filter(c => c !== 'new-arrivals' && current.groups.includes(c)).length;
  const related = items.filter(p => p.handle !== current.handle && !look.includes(p) && score(p))
    .sort((a, b) => score(b) - score(a)).slice(0, 4);
  return { look, related };
}
