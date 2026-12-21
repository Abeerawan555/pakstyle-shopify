# PakStyle Shopify catalog preparation

Historical preparation notes. The [Phase 2B record](PHASE-2B.md) supersedes the original pricing plan and documents the approved USD draft import.

## Proposed catalog

[The dataset](../shopify-app/catalog/pakstyle.json) includes the existing handles, descriptions, HTML, image paths, alt text, file checksums, Shopify taxonomy IDs, SKUs and assignments. The importer verifies each against the source where applicable. It ignores local product and variant IDs.

Every product is a PakStyle draft with one color and sizes **S, M, L, XL**. Append a hyphen and size to the SKU prefix, e.g. `PS-SK-NVY-XL`. Each variant uses the price shown. All eight belong to **New Arrivals** in addition to the collections below.

| Product | PKR | Color | SKU prefix | Shopify category | Other collections |
| --- | ---: | --- | --- | --- | --- |
| Royal Navy Shalwar Kameez | 4,999 | Navy Blue | PS-SK-NVY | Salwar Kameez & Suit Sets | Traditional Wear |
| Truck Art Streetwear Hoodie | 3,499 | Black | PS-HD-BLK | Hoodies | Streetwear, Outerwear |
| Classic White Kurta Pajama | 3,999 | Off White | PS-KP-IVR | Kurtas & Kurta Sets | Traditional Wear |
| Calligraphy Art Graphic Tee | 1,999 | Black | PS-GT-BLK | T-Shirts | Streetwear |
| Heritage Embroidered Waistcoat | 5,499 | Maroon | PS-WC-MRN | Vests | Traditional Wear, Outerwear |
| Truck Art Bomber Jacket | 6,999 | Olive Green | PS-BJ-OLV | Bomber Jackets | Streetwear, Outerwear |
| Geometric Art Joggers | 2,799 | Charcoal Grey | PS-JG-CHR | Joggers | Streetwear, Bottoms |
| Heritage Crest Polo | 2,499 | Forest Green | PS-PL-GRN | Polos | Streetwear |

- **Proposed changes** include 5 manual collections, 8 draft products, 32 variants, 20 memberships and 8 images. No publications, edits to existing items or deletions are planned.
- **Inventory** defaults to 10 available demo units per variant at one approved active merchant location, 320 total. Tracking stays on and overselling is disabled. A separate zero-stock plan omits initial quantities.
- **Images** retain their local paths. Seven originals are JPEGs with .png filenames. The corrected jacket is a PNG. File signatures and SHA-256 checksums are validated before staging with matching filenames and MIME types.

## Verified store and access

Both APIs responded at version 2026-10 on the same partner development store. Pagination covered 21 Admin products, 30 variants and 3 collections. No candidate handle, title or SKU collisions were found. Product, variant and collection IDs and update timestamps matched before and after the dry runs. The Storefront API returned 15 visible products and no matching handles.

**Pricing blocks import.** The API recognizes PKR, but the store prices products in USD. PKR is absent from enabled presentment currencies. The Storefront Pakistan context resolved to US/USD, and all 15 visible products quoted USD. Sending 4999 directly would set the wrong base price. The script refuses to do that. No exchange rate, payment eligibility or market configuration is assumed.

For Phase 2B, approve a PKR-base development environment or a separate USD-base design with agreed USD prices and Pakistan market pricing. The latter requires additional implementation and verification of Markets and payment compatibility. Enabling presentment alone cannot change the units of a base price. See [Shopify's local currency guide](https://help.shopify.com/en/manual/markets/customizations/local-currencies/).

| Capability | Verified access and decision |
| --- | --- |
| Catalog | `read_products` and `write_products` granted. Product, media and inventory item reads succeeded. [productSet](https://shopify.dev/docs/api/admin-graphql/2026-10/mutations/productSet) and [collectionCreate](https://shopify.dev/docs/api/admin-graphql/2026-10/mutations/collectionCreate) require product write access and applicable user permissions. |
| Inventory | Location query denied. Approve [read_locations](https://shopify.dev/docs/apps/build/inventory-management-apps/migrate-to-read-locations) and a location for demo quantities, or approve zero stock. Inventory read/write scopes are absent. [Inventory item inputs](https://shopify.dev/changelog/posts/inventoryitem-queryable-and-updatable-with-products-scopes) use product scopes. Initial quantity acceptance is untested. No standalone inventory write is planned. |
| Images | File read/write scopes are absent. The plan uses [stagedUploadsCreate](https://shopify.dev/docs/api/admin-graphql/2026-10/mutations/stagedUploadsCreate) and product files. Shopify's [general media workflow](https://shopify.dev/docs/apps/build/product-merchandising/products-and-collections/manage-media) lists `write_files`. Confirm authorization for the staged product image path in Phase 2B. No file library management is planned. |
| Publications and Markets | Publication and Markets reads were denied. Neither publication scope is granted. This script never publishes or changes settings. Consider `read_publications` for channel discovery and [write_publications](https://shopify.dev/docs/api/admin-graphql/2026-10/mutations/publishablePublish) only for a separate approved publication. |

No new scopes were requested. No live mutation, file upload or order was attempted.

## Reproduce the read-only checks

Use the local admin app's Node environment and development dependencies. The CLI reads only the local admin .env for credentials. Keep it out of the storefront, web server routes and deployment jobs. From the repository root run

```sh
npm --prefix shopify-app run catalog -- --dry-run
node --test --test-isolation=none shopify-app/test/catalog.test.js shopify-app/test/security.test.js headless-store/tests/cart.test.mjs
```

The default is read-only. The report goes to ignored `shopify-app/.pakstyle/plan.json`. Review its blockers even when the simulation succeeds. For zero stock append `--no-stock`. For a stocked plan supply `--location=<approved Shopify Location GID>` after access is available. The script never selects a location implicitly.

The dry run checked all eight leaf categories and 11 GraphQL documents against the live schema, including deprecation checks and local input validation for 21 proposed mutation calls. The three mutation documents stayed local. The simulator uses temporary stand-ins only for variable validation. All unresolved product IDs and SKU-to-variant IDs remain null. The 28 passing tests include 12 catalog tests using local fixtures and mocked writes. The admin dependency audit reported zero vulnerabilities.

## Phase 2B safeguards

1. Approve pricing, options, memberships, inventory and image permissions. Run a fresh dry run for the intended development store. Any conflict blocks the entire import. Existing unowned or automated collections require manual review.
2. Only a clear plan produces a confirmation fingerprint bound to the shop, catalog, inventory choices and planned changes. After explicit approval the local CLI requires both `--apply` and `--confirm=<fingerprint>` with identical inventory options. It rechecks the store and takes a local lock. Run from one workstation at a time.
3. The first image upload precedes collection creation. Each new draft includes its variants, image, category and memberships in one create-only productSet. New resources have a `pakstyle.catalog_key` metafield. Repeated runs validate and skip matching owned records. They never top up inventory or adopt unrelated records.
4. Writes are sequential and can partially complete. On failure, stop, inspect the result and rerun a dry run. Never blindly replay an uncertain mutation. A fresh scan can recover the IDs of matching drafts. Check for an interrupted process before clearing any stale local lock.
5. The ignored `shopify-app/.pakstyle/mapping.json` records returned Shopify IDs under each handle and SKU. Confirm the final mapping, media readiness, memberships, prices and inventory before a separate publication or storefront cutover. Checkout remains unverified.
