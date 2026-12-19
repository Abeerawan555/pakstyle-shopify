/**
 * PakStyle Local Product Catalog
 * 
 * These products use AI-generated images and override the Shopify test catalog
 * until real products are added to the Shopify admin.
 * 
 * To remove this overlay and use only Shopify products, simply stop importing
 * this file and revert ProductCard / page.jsx changes.
 */

export const pakstyleProducts = [
  {
    id: 'pakstyle-1',
    title: 'Royal Navy Shalwar Kameez',
    handle: 'royal-navy-shalwar-kameez',
    description: 'Premium shalwar kameez in rich navy blue with intricate gold embroidery on the collar and cuffs. Crafted from the finest cotton-silk blend for a luxurious feel.',
    descriptionHtml: '<p>Premium shalwar kameez in rich navy blue with intricate gold embroidery on the collar and cuffs. Crafted from the finest cotton-silk blend for a luxurious feel.</p>',
    localImage: '/products/shalwar-kameez.png',
    priceRange: { minVariantPrice: { amount: '4,999', currencyCode: 'PKR' } },
    images: { edges: [{ node: { url: '/products/shalwar-kameez.png', altText: 'Royal Navy Shalwar Kameez' } }] },
    variants: { edges: [{ node: { id: 'pakstyle-v1', title: 'Default', availableForSale: true, price: { amount: '4,999', currencyCode: 'PKR' } } }] },
  },
  {
    id: 'pakstyle-2',
    title: 'Truck Art Streetwear Hoodie',
    handle: 'truck-art-streetwear-hoodie',
    description: 'Bold streetwear hoodie featuring geometric Pakistani truck art inspired patterns in vibrant orange and teal on premium black fabric. The perfect fusion of culture and street fashion.',
    descriptionHtml: '<p>Bold streetwear hoodie featuring geometric Pakistani truck art inspired patterns in vibrant orange and teal on premium black fabric. The perfect fusion of culture and street fashion.</p>',
    localImage: '/products/streetwear-hoodie.png',
    priceRange: { minVariantPrice: { amount: '3,499', currencyCode: 'PKR' } },
    images: { edges: [{ node: { url: '/products/streetwear-hoodie.png', altText: 'Truck Art Streetwear Hoodie' } }] },
    variants: { edges: [{ node: { id: 'pakstyle-v2', title: 'Default', availableForSale: true, price: { amount: '3,499', currencyCode: 'PKR' } } }] },
  },
  {
    id: 'pakstyle-3',
    title: 'Classic White Kurta Pajama',
    handle: 'classic-white-kurta-pajama',
    description: 'Elegant off-white kurta pajama set with subtle hand-embroidered patterns along the neckline. Pure cotton comfort for every occasion.',
    descriptionHtml: '<p>Elegant off-white kurta pajama set with subtle hand-embroidered patterns along the neckline. Pure cotton comfort for every occasion.</p>',
    localImage: '/products/kurta-white.png',
    priceRange: { minVariantPrice: { amount: '3,999', currencyCode: 'PKR' } },
    images: { edges: [{ node: { url: '/products/kurta-white.png', altText: 'Classic White Kurta Pajama' } }] },
    variants: { edges: [{ node: { id: 'pakstyle-v3', title: 'Default', availableForSale: true, price: { amount: '3,999', currencyCode: 'PKR' } } }] },
  },
  {
    id: 'pakstyle-4',
    title: 'Calligraphy Art Graphic Tee',
    handle: 'calligraphy-art-graphic-tee',
    description: 'Premium black oversized tee featuring bold Urdu calligraphy-inspired typography art in gold and white. A statement piece for the modern Pakistani.',
    descriptionHtml: '<p>Premium black oversized tee featuring bold Urdu calligraphy-inspired typography art in gold and white. A statement piece for the modern Pakistani.</p>',
    localImage: '/products/graphic-tee.png',
    priceRange: { minVariantPrice: { amount: '1,999', currencyCode: 'PKR' } },
    images: { edges: [{ node: { url: '/products/graphic-tee.png', altText: 'Calligraphy Art Graphic Tee' } }] },
    variants: { edges: [{ node: { id: 'pakstyle-v4', title: 'Default', availableForSale: true, price: { amount: '1,999', currencyCode: 'PKR' } } }] },
  },
  {
    id: 'pakstyle-5',
    title: 'Heritage Embroidered Waistcoat',
    handle: 'heritage-embroidered-waistcoat',
    description: 'Stunning deep maroon waistcoat with intricate gold threadwork traditional Sindhi embroidery. Perfect for weddings and formal occasions.',
    descriptionHtml: '<p>Stunning deep maroon waistcoat with intricate gold threadwork traditional Sindhi embroidery. Perfect for weddings and formal occasions.</p>',
    localImage: '/products/embroidered-waistcoat.png',
    priceRange: { minVariantPrice: { amount: '5,499', currencyCode: 'PKR' } },
    images: { edges: [{ node: { url: '/products/embroidered-waistcoat.png', altText: 'Heritage Embroidered Waistcoat' } }] },
    variants: { edges: [{ node: { id: 'pakstyle-v5', title: 'Default', availableForSale: true, price: { amount: '5,499', currencyCode: 'PKR' } } }] },
  },
  {
    id: 'pakstyle-6',
    title: 'Truck Art Bomber Jacket',
    handle: 'truck-art-bomber-jacket',
    description: 'Pakistani-inspired bomber jacket in olive green with colorful traditional truck art embroidery patches. Where heritage meets modern streetwear.',
    descriptionHtml: '<p>Pakistani-inspired bomber jacket in olive green with colorful traditional truck art embroidery patches. Where heritage meets modern streetwear.</p>',
    localImage: '/products/bomber-jacket.png',
    priceRange: { minVariantPrice: { amount: '6,999', currencyCode: 'PKR' } },
    images: { edges: [{ node: { url: '/products/bomber-jacket.png', altText: 'Truck Art Bomber Jacket' } }] },
    variants: { edges: [{ node: { id: 'pakstyle-v6', title: 'Default', availableForSale: true, price: { amount: '6,999', currencyCode: 'PKR' } } }] },
  },
  {
    id: 'pakstyle-7',
    title: 'Geometric Art Joggers',
    handle: 'geometric-art-joggers',
    description: 'Premium streetwear joggers in charcoal grey with subtle geometric patterns inspired by Islamic art. Tapered fit with elastic cuffs for maximum comfort.',
    descriptionHtml: '<p>Premium streetwear joggers in charcoal grey with subtle geometric patterns inspired by Islamic art. Tapered fit with elastic cuffs for maximum comfort.</p>',
    localImage: '/products/jogger-pants.png',
    priceRange: { minVariantPrice: { amount: '2,799', currencyCode: 'PKR' } },
    images: { edges: [{ node: { url: '/products/jogger-pants.png', altText: 'Geometric Art Joggers' } }] },
    variants: { edges: [{ node: { id: 'pakstyle-v7', title: 'Default', availableForSale: true, price: { amount: '2,799', currencyCode: 'PKR' } } }] },
  },
  {
    id: 'pakstyle-8',
    title: 'Heritage Crest Polo',
    handle: 'heritage-crest-polo',
    description: 'Premium forest green polo shirt with elegant embroidered crest logo. Ribbed collar with gold trim accent for a refined look.',
    descriptionHtml: '<p>Premium forest green polo shirt with elegant embroidered crest logo. Ribbed collar with gold trim accent for a refined look.</p>',
    localImage: '/products/polo-shirt.png',
    priceRange: { minVariantPrice: { amount: '2,499', currencyCode: 'PKR' } },
    images: { edges: [{ node: { url: '/products/polo-shirt.png', altText: 'Heritage Crest Polo' } }] },
    variants: { edges: [{ node: { id: 'pakstyle-v8', title: 'Default', availableForSale: true, price: { amount: '2,499', currencyCode: 'PKR' } } }] },
  },
];

/**
 * Get a subset of PakStyle products
 * @param {number} count - Number of products to return
 * @returns {Array} Array of product objects
 */
export function getPakstyleProducts(count = 8) {
  return pakstyleProducts.slice(0, count);
}

/**
 * Get a single PakStyle product by handle
 * @param {string} handle - Product handle/slug
 * @returns {Object|null} Product object or null
 */
export function getPakstyleProductByHandle(handle) {
  return pakstyleProducts.find(p => p.handle === handle) || null;
}
