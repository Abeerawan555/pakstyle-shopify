# PakStyle

Pakistani menswear inspired by truck art, calligraphy and traditional embroidery. Built by Abeer Awan as a Shopify development and headless commerce portfolio.

**[Visit the live demo](https://pakstyle-shopify.vercel.app/)** · [Browse the collection](https://pakstyle-shopify.vercel.app/products) · [Setup guide](docs/SETUP.md)

![PakStyle Lahore campaign featuring the embroidered Truck Art Bomber Jacket](headless-store/public/editorial/lahore.webp)

> **Demo storefront.** Prices are shown in USD. Preview selections stay in the browser and do not reserve inventory. Checkout, payments and order placement are disabled on the headless site.

## Architecture

| Component | Technology | Responsibility |
| --- | --- | --- |
| [Headless storefront](headless-store/) | Next.js 16 App Router, React 19, CSS, Tailwind CSS 3 | Public Vercel site. Server-rendered pages and a server-only Shopify Storefront GraphQL client. |
| [Native theme](theme/) | Shopify Online Store 2.0, Liquid, JSON templates, CSS, JavaScript | Separate storefront rendered by Shopify. Uses the store’s products, theme settings and navigation. |
| [Local admin](shopify-app/) | Node.js, Express 4, Shopify Admin GraphQL | Loopback-only dashboard with authentication, roles and explicit write controls. |
| [Catalog tooling](shopify-app/catalog/) | Node.js, GraphQL, SHA-256 | Validates the product dataset, detects conflicts and maintains private draft mappings. Independent of the storefront build. |

### How shopping works

1. The Next.js server requests the eight PakStyle handles through the Storefront API. It matches Shopify product and variant IDs, SKUs, sizes, USD prices and availability. Unrelated development-store products stay outside the edit.
2. Products without matching live data use the local USD preview. Search, filters, sorting and suggestions use the same visible collection. Visitors can zoom images, compare sizes, open Quick View, save favourites and revisit recent products.
3. The demo bag stores only local selections. A separate server route handles eligible Shopify cart actions, checks request origin and keeps the private cart identifier in an HttpOnly cookie. Demo IDs never enter that cart.
4. The admin dashboard reads products, inventory and available discounts directly from Shopify. It supports stock alerts, CSV exports and previews of bulk tags and discount codes. Missing access is indicated in the dashboard.

## Run locally

Use Node.js 24 and npm. Install each application from its own lockfile. The storefront can display the local preview without Shopify credentials.

```sh
git clone https://github.com/Abeerawan555/pakstyle-shopify.git
cd pakstyle-shopify/headless-store
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). To enable Storefront reads, create `headless-store/.env.local` from [the example](headless-store/.env.example) if missing. Set `SHOPIFY_STORE_DOMAIN` and `SHOPIFY_STOREFRONT_ACCESS_TOKEN` on the server only. Restart the development server after changes.

For the **private admin**, follow [the local configuration guide](shopify-app/README.md). Use a separate `shopify-app/.env` with a local login and Admin credentials. Start in viewer mode with writes disabled. From the repository root, run `npm --prefix shopify-app ci` and `npm --prefix shopify-app start`. Keep the dashboard on loopback and out of Vercel.

For the **Liquid theme**, use Shopify CLI and run `shopify theme check --path theme` from the repository root. The [Phase 6 theme improvements](https://github.com/Abeerawan555/pakstyle-shopify/tree/feature/pakstyle-liquid-phase-6/theme) remain isolated pending a safe preview and explicit deployment approval.

## Validation

Run these commands from the repository root after installing both applications.

```sh
npm --prefix headless-store run lint -- --max-warnings=0
npm --prefix headless-store test
npm --prefix headless-store run build
npm --prefix headless-store run test:routes
npm --prefix shopify-app test
npm --prefix headless-store audit
npm --prefix shopify-app audit
```

The tests use local fixtures for Shopify operations. The production route tests need a completed build. Neither the catalog CLI nor the legacy seeding script is part of setup, testing or deployment.

## Shopify status and release boundaries

- Both GraphQL integrations use API version `2026-10`. The [Phase 2B record](docs/PHASE-2B.md) documents eight draft products, 32 variants, five collections and 20 memberships. Those counts describe the earlier import, not a current inventory or publication check.
- Confirm inventory at the intended location, the corrected jacket image, publication to the correct Storefront channel, USD prices and availability before treating any preview item as purchasable. Size measurements, delivery terms and returns remain unconfirmed. Newsletter requests open the visitor’s email app.
- The original image files and their paths are preserved. The importer validates file signatures and checksums and stages PNG or JPEG accordingly. A previous jacket draft is flagged for media review. No image is automatically replaced in Shopify.
- Keep local credentials, backups and `shopify-app/.pakstyle/` reports outside Git. Never prefix Shopify credentials with `NEXT_PUBLIC_`. Admin secrets belong exclusively in the private application.
- Vercel builds **only** `headless-store/` from `main`. The [separate theme workflow](.github/workflows/deploy.yml) can deploy changes under `theme/` on pushes to `main`. Do not merge theme work before preview validation and approval.
