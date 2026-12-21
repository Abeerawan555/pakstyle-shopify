# PakStyle Setup Guide

## Prerequisites
- Node.js 24 LTS recommended. The storefront also supports Node.js 22.18+ on the 22.x line.
- npm available
- Shopify CLI for Liquid theme checks
- Git installed
- Existing Shopify access only for authenticated API reads or an approved theme preview

## Clone the Repository
```bash
git clone https://github.com/Abeerawan555/pakstyle-shopify.git
cd pakstyle-shopify
```

## Theme Setup

Run `shopify theme check --path theme` at the repository root. Keep the Phase 6 theme branch separate. Preview it in an approved unpublished environment before considering a merge. Changes to `theme/` on `main` can trigger a live deployment.

## Headless Store Setup

1. In `headless-store`, copy `.env.example` to `.env.local` only if the local file is missing.
2. Set `SHOPIFY_STORE_DOMAIN` to the store's myshopify.com hostname without a scheme or path. Set `SHOPIFY_STOREFRONT_ACCESS_TOKEN` to the existing public Storefront token.
3. Run `npm ci`, `npm run lint` and `npm test`. Next.js 16 runs the build separately from ESLint.
4. Run `npm run dev` for development. To verify a production build, run `npm run build` and then `npm run test:routes`. The route tests start a temporary loopback server and use Shopify fixtures.

All Shopify calls use the server. Keep credentials out of `NEXT_PUBLIC_` variables. Never place the Admin credential in this directory. The legacy product creation script is outside this setup and requires separate approval.

The cart endpoint accepts a fixed set of actions. It stores the full Shopify cart ID in an HttpOnly cookie and migrates the previous browser storage entry on a successful read. Local preview products without a real purchasable variant remain visible with purchasing disabled.

## Local Admin Setup

1. In `shopify-app`, copy `.env.example` to `.env` only if the file is missing.
2. Configure `SHOP` with the store hostname and `SHOPIFY_ADMIN_ACCESS_TOKEN` with this store's Admin API credential.
3. Choose a separate `ADMIN_USERNAME` and a random `ADMIN_PASSWORD` of 24 to 256 printable ASCII characters without spaces. Use a password manager. Keep `ADMIN_ROLE` set to `viewer` with `ADMIN_WRITES_ENABLED` disabled for read-only access.
4. Run `npm ci`, `npm test` and `npm start`. Open the configured port on `127.0.0.1`. Enter the local login from this application's ignored environment file in the browser's authentication prompt.

The server binds only to IPv4 loopback. Keep it private on the development machine. Do not proxy or tunnel this HTTP Basic login. A local `operator` can submit real tag or discount requests when the Shopify app has matching write scopes. Enable this role only for authorized work. Restart after changing configuration.

The dashboard leaves order totals unavailable if the app lacks the required scope. The dashboard uses paginated catalog reads. The automated tests use mocks for Shopify requests.

Keep local environment files out of Git. If a credential is disclosed, revoke it with its issuer and update the local file.
