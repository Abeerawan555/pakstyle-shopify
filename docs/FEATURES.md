# PakStyle feature guide

## Public storefront

- [Homepage](https://pakstyle-shopify.vercel.app/) with campaign navigation, categories and product shelves.
- [Collection](https://pakstyle-shopify.vercel.app/products) with shared search results, price, size and category filters, sorting and Quick View.
- Product pages with USD prices, full-size gallery, zoom, keyboard navigation, size selection, recently viewed items and complementary looks.
- A persistent wishlist and local demo bag. Shopify cart state is separate. Headless checkout is disabled.
- About, contact, sizing, FAQs, shipping and returns pages. The newsletter form opens an email request.
- Responsive image delivery, local fonts, canonical and social metadata, a sitemap, robots rules and JSON-LD. Preview products carry no offer, inventory or review claims in structured data.

## Native Shopify theme

Online Store 2.0 sections, snippets and JSON templates live in `theme/`. The Phase 6 search, cart, gallery, filtering and navigation improvements are on a [separate branch](https://github.com/Abeerawan555/pakstyle-shopify/tree/feature/pakstyle-liquid-phase-6). Preview validation and deployment approval are pending.

## Private admin

The [local dashboard](../shopify-app/README.md) supports product search, inventory summaries, low-stock alerts, CSV exports, bulk tag editing and discount management. Data and actions depend on Shopify access, local role and write configuration.

See [the setup guide](SETUP.md) for configuration and [the Phase 2B record](PHASE-2B.md) for the historical import and remaining Shopify verification.
