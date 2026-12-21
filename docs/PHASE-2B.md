# PakStyle Phase 2B • USD draft import

The existing development store stays in USD. The [catalog](../shopify-app/catalog/pakstyle.json) uses explicit USD retail prices. Its original PKR amounts are retained solely to validate source data and relative price order. There is no currency conversion or PKR fallback.

## Verified in Shopify Admin during Phase 2B

| Product | USD per size | Collection memberships in addition to New Arrivals |
| --- | ---: | --- |
| Royal Navy Shalwar Kameez | 59.99 | Traditional Wear |
| Truck Art Streetwear Hoodie | 41.99 | Streetwear, Outerwear |
| Classic White Kurta Pajama | 47.99 | Traditional Wear |
| Calligraphy Art Graphic Tee | 23.99 | Streetwear |
| Heritage Embroidered Waistcoat | 65.99 | Traditional Wear, Outerwear |
| Truck Art Bomber Jacket | 83.99 | Streetwear, Outerwear |
| Geometric Art Joggers | 33.99 | Streetwear, Bottoms |
| Heritage Crest Polo | 29.99 | Streetwear |

- Eight draft products have 32 unique SKUs and variant IDs across S, M, L and XL. Each original description, handle, category, color, size and price was checked. All eight images are ready and reachable.
- The importer uses explicit product selections for the five manual collections. Shopify initially returned Streetwear without a source and rejected an empty selection. The importer reused that verified empty PakStyle collection and initialized its source with real product IDs after draft creation. The 20 expected memberships were verified.
- The existing 21 products, 30 variants, three collections and backed-up store settings matched the pre-import snapshot. A repeat run using a read-only transport found no pending creations and returned the same product, variant and collection IDs.
- The original backup, current plan and real handle-to-product and SKU-to-variant mappings stay local in ignored `shopify-app/.pakstyle/`. Preserve `mapping.json` and the backup directory. A fresh draft scan can recover the IDs.

## Pending access and release checks at the time of import

Inventory tracking is on, overselling is disabled and all 32 draft variants have zero units. The Storefront API reports USD in the default context. It cannot return the eight drafts yet. The live storefront has not been switched to this catalog.

The existing app has product permissions. Keep them and add only the following scopes for the remaining work.

- [read_locations](https://shopify.dev/docs/apps/build/inventory-management-apps/migrate-to-read-locations) to identify an active merchant location that fulfills online orders.
- [read_inventory](https://shopify.dev/docs/api/admin-graphql/2026-10/objects/InventoryLevel) to verify available and on-hand balances at the selected location.
- [write_publications](https://shopify.dev/docs/api/admin-graphql/2026-10/mutations/publishablePublish) for publication discovery and publishing to the confirmed Storefront sales channel. [Write scopes include read access](https://shopify.dev/docs/apps/build/authentication-authorization/manage-access-scopes).

The existing custom app has no optional grants for these capabilities. Use [Shopify's instructions for the existing app](https://shopify.dev/docs/apps/build/authentication-authorization/legacy/admin-custom-apps). No extra file, payment or market permissions are requested.

1. Inspect eligible locations and choose the intended demo location. Run `npm --prefix shopify-app run catalog -- --dry-run --stock-drafts --location=<verified-location-GID>`. Review the plan before applying with the same location and stock flag plus its exact confirmation. Never use a guessed location ID.
2. The stock step verifies all eight owned drafts and requires matching per-location figures. It uses [productVariantsBulkUpdate](https://shopify.dev/docs/api/admin-graphql/2026-10/mutations/productVariantsBulkUpdate) with a zero-quantity precondition. It skips already complete groups and stops on mixed stock. The 320-unit adjustment has only been tested with mocks. Stop on any unexpected permission or inventory result.
3. Confirm 10 available units per SKU before publication. Identify the publication tied to the actual Storefront client, verify visibility settings and avoid unrelated sales channels. Activate and publish only the verified PakStyle records. Publication is separate from the draft importer.
4. Query the Storefront API for all eight handles and all 32 variants. Compare IDs, availability, selected options, amounts, currencies, images and memberships against Shopify. Do not enable payments or place orders.

## Current storefront integration

The Next.js storefront checks the eight handles and matches Shopify SKUs, sizes, IDs and USD prices. Unmatched products use the preview catalog. The demo bag is local and checkout remains disabled.

The corrected jacket PNG has a different digest from the JPEG used during Phase 2B. Validation checks the current bytes and recognizes the exact earlier jacket marker without accepting unrelated catalog changes. The report lists older artwork in `previousImages`. Shopify media readiness alone does not verify the corrected lettering. Review the remote draft separately before publication. The checksum fix does not upload or alter any Shopify media.
