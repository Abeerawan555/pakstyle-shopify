export const origin = 'https://pakstyle-shopify.vercel.app';
export const siteTitle = 'PakStyle — Pakistani Streetwear';
export const siteDescription = 'Explore Pakistani menswear, embroidered outerwear and kurta sets. Browse the USD demo collection and try the shopping bag. Checkout is disabled.';
export const absolute = path => new URL(path, origin).href;
const campaign = { url: '/editorial/lahore.webp', alt: 'PakStyle embroidered bomber in Lahore' };

export function pageMetadata(path, title, description, image = campaign, index = true) {
  const socialTitle = title ? title + ' — PakStyle' : siteTitle;
  const url = absolute(path);
  const images = [{ ...image, url: absolute(image.url) }];
  return {
    ...(title && { title }),
    description,
    alternates: { canonical: url },
    ...(!index && { robots: { index: false, follow: true } }),
    openGraph: { title: socialTitle, description, siteName: 'PakStyle', type: 'website', url, images },
    twitter: { card: 'summary_large_image', title: socialTitle, description, images },
  };
}

export function productDescription(item) {
  return item.description + (item.preview ? ' Demo preview only. Checkout is disabled.' : ' Checkout is disabled.');
}

// A preview price is not a purchasable Offer. Never infer reviews, stock or sales.
export function productSchema(item) {
  return {
    '@context': 'https://schema.org', '@type': 'Product',
    name: item.title, description: productDescription(item),
    url: absolute('/products/' + item.handle),
    image: [item.image, item.look].filter(Boolean).map(absolute),
    color: item.color, brand: { '@type': 'Brand', name: 'PakStyle' },
  };
}

export function jsonLd(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
