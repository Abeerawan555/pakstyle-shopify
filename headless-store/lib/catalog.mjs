import { isVariantId } from './cart.mjs';

export const categories = [
  ['streetwear', 'Streetwear'], ['traditional-wear', 'Traditional Wear'],
  ['outerwear', 'Outerwear'], ['bottoms', 'Bottoms'],
];
export const collections = [...categories, ['new-arrivals', 'New Arrivals']];
export const sizes = ['S', 'M', 'L', 'XL'];

// Verified USD draft prices, ordered for the launch edit. No local IDs enter the cart.
const edit = {
  'truck-art-bomber-jacket': ['83.99', 'Olive Green', 'BJ-OLV', ['streetwear', 'outerwear'], 'Ribbed collar, cuffs and hem with multicolor embroidered patches.', 'outerwear'],
  'royal-navy-shalwar-kameez': ['59.99', 'Navy Blue', 'SK-NVY', ['traditional-wear'], 'Cotton and silk blend with gold embroidery at the collar and cuffs.', 'tradition'],
  'truck-art-streetwear-hoodie': ['41.99', 'Black', 'HD-BLK', ['streetwear', 'outerwear'], 'Black fabric with geometric truck art on the body and sleeves.', 'streetwear'],
  'classic-white-kurta-pajama': ['47.99', 'Off White', 'KP-IVR', ['traditional-wear'], 'Pure cotton with a hand-embroidered neckline.', 'traditional-wear'],
  'calligraphy-art-graphic-tee': ['23.99', 'Black', 'GT-BLK', ['streetwear'], 'Oversized cut with gold and white lettering on black.', 'calligraphy'],
  'heritage-embroidered-waistcoat': ['65.99', 'Maroon', 'WC-MRN', ['traditional-wear', 'outerwear'], 'Sleeveless, button-front cut with intricate Sindhi threadwork.'],
  'geometric-art-joggers': ['33.99', 'Charcoal Grey', 'JG-CHR', ['streetwear', 'bottoms'], 'Tapered legs with geometric side details and elastic cuffs.', 'bottoms'],
  'heritage-crest-polo': ['29.99', 'Forest Green', 'PL-GRN', ['streetwear'], 'Embroidered crest and a ribbed collar with gold trim.'],
};
export const handles = Object.keys(edit);
export const art = name => '/editorial/' + name + '.webp';
export const categoryName = handle => collections.find(([slug]) => slug === handle)?.[1];
export function money(amount, currency = 'USD') {
  if (!/^[A-Z]{3}$/.test(currency) || !/^\d+(\.\d+)?$/.test(String(amount))) return 'Price unavailable';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(Number(amount));
}

export function catalogProduct(original, live) {
  const { title, handle, description, localImage } = original;
  const [price, color, sku, groups, details, campaign] = edit[handle];
  const item = { title, handle, description, color, details, groups: [...groups, 'new-arrivals'],
    image: art(localImage.split('/').pop().split('.')[0]), look: campaign && art(campaign),
    price, currency: 'USD', variants: [], preview: true };
  if (live?.handle !== handle || !/^gid:\/\/shopify\/Product\/[1-9]\d*$/.test(live.id)) return item;
  const variants = sizes.map(size => {
    const v = live.variants?.edges?.find(({node}) => node?.sku === 'PS-' + sku + '-' + size &&
      node.selectedOptions?.some(o => o.name === 'Size' && o.value === size))?.node;
    if (!v || !isVariantId(v.id) || v.price?.currencyCode !== 'USD' || !(Number(v.price.amount) > 0)) return null;
    return { size, id: v.id, amount: v.price.amount,
      available: live.availableForSale === true && v.availableForSale === true && v.currentlyNotInStock === false };
  }).filter(Boolean);
  if (!variants.length) return item;
  const min = variants.reduce((a, b) => Number(a.amount) < Number(b.amount) ? a : b);
  return { ...item, preview: false, price: min.amount, variants };
}

export function searchCatalog(items, term) {
  const terms = term.toLowerCase().match(/[\p{L}\p{N}]+/gu);
  if (!terms) return [];
  const category = collections.find(([id]) => id === terms.join('-'));
  if (category) return filterCatalog(items, category[0]);
  return items.filter(item => {
    const haystack = [item.title, item.color, item.description, ...item.groups.map(categoryName)].join(' ').toLowerCase();
    return terms.every(word => haystack.includes(word));
  });
}

export function filterCatalog(items, group, sort) {
  const result = items.filter(item => !group || item.groups.includes(group));
  if (sort === 'high' || sort === 'low') result.sort((a, b) => (a.price - b.price) * (sort === 'low' ? 1 : -1));
  if (sort === 'name') result.sort((a, b) => a.title.localeCompare(b.title));
  return result;
}
