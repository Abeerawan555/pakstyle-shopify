# PakStyle local admin

Run this Express app on a trusted workstation. It binds to IPv4 loopback and requires HTTP Basic authentication on pages, assets and API routes. Keep the app off public hosts, proxies and tunnels.

## Start

1. In `shopify-app`, run `npm ci` with Node.js 22.12 or newer.
2. For a new installation, copy `.env.example` to `.env`. Keep existing local configuration intact. Set the Shopify hostname and Admin token, then set a separate local username and a unique random password of 24–256 printable ASCII characters without spaces. Keep credentials out of source control.
3. Run `npm start`. Open [the dashboard](http://127.0.0.1:3001/) on the configured port and sign in with the local credentials. Use `npm test` for offline route tests.

## Data and permissions

- Refresh retrieves the current Shopify catalog through Admin GraphQL 2026-10. Stock units sum only reported quantities on tracked variants across the store. A dash means a quantity is unavailable. Untracked and unknown quantities never trigger alerts.
- The threshold defaults to five units. Alerts include nonpositive quantities. Following an alert keeps the chosen threshold. CSV downloads include all matching pages at variant level. They may contain private catalog data.
- The server checks the installed app's scopes. Missing product, discount or order access is identified in the dashboard. The order count covers only orders visible to the app.
- The default viewer can inspect data and preview edits. Applying tag changes or creating discount codes requires an operator, an explicit local write opt-in and the corresponding Shopify write permission. Keep `ADMIN_WRITES_ENABLED=false` for preview use. Configuration changes require restarting the server.
- A tag operation covers up to 50 selected products. Changes run individually. After an interrupted operation, refresh and check the affected products before retrying. The discount library shows the first code per code discount.
