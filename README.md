# PakStyle — Custom Shopify Store

A fully custom enterprise-grade Shopify store built from scratch.
Built by Abeer Awan — Frontend & Shopify Developer

## Live Links
- 🌐 Headless Frontend: https://pakstyle-shopify.vercel.app/
- 🛍️ Shopify Theme: https://pakstyle-dev.myshopify.com/?preview_theme_id=152135794871
- 📦 GitHub: https://github.com/abeerdeveloper/pakstyle-shopify

## What Was Built
PakStyle is a complete end-to-end Shopify project with a native theme, a headless storefront, and a custom admin application. The project spans 13 phases, including theme design, custom storefront experience, backend tools, and deployment automation.

## Tech Stack
- Shopify Liquid, Online Store 2.0, Shopify CLI
- React 19, Next.js 16, Tailwind CSS 3
- Node.js, Express.js
- Shopify Admin API, Storefront API, GraphQL
- Vercel (headless deployment)
- Git, GitHub Actions (CI/CD)

## Project Structure
- `/theme` — Shopify theme source with Liquid templates, sections, snippets, assets, and storefront configuration.
- `/headless-store` — Next.js 16 App Router storefront connected to Shopify Storefront API.
- `/shopify-app` — Custom Node.js / Express Shopify app with admin KPI dashboard, bulk product tag editor, stock alerts, and discount generator.
- `/docs` — Documentation, setup instructions, feature reference, and deployment notes.

## Setup Instructions
### Theme
1. Install Shopify CLI.
2. Authenticate with Shopify and target `pakstyle-dev.myshopify.com`.
3. Use `shopify theme serve` for local theme preview.

### Headless Store
1. Use Node.js 24 LTS or Node.js 22.18+ on the 22.x line. In `headless-store`, copy `.env.example` to `.env.local` on first setup.
2. Set `SHOPIFY_STORE_DOMAIN` and `SHOPIFY_STOREFRONT_ACCESS_TOKEN`. Both stay on the Next.js server.
3. Run `npm ci`, `npm test` and `npm run dev`.

### Shopify App
1. In `shopify-app`, copy `.env.example` to `.env` on first setup.
2. Configure the Admin API credential and a separate local login as described in [Setup](docs/SETUP.md).
3. Run `npm ci`, `npm test` and `npm start`. The admin is restricted to loopback and defaults to read-only access.

## Features Built
- Custom Shopify theme with sections, product pages, collection templates, cart drawer, and responsive design.
- Headless storefront with Next.js, product search, collection pages, and cart integration.
- Shopify app with dashboard metrics, bulk tag editing, low stock alerts, and discount code generation.
- Deployment automation with GitHub Actions and Vercel-ready configuration.

## Screenshots
_Add screenshots here after capture._

## Developer
Abeer Awan
- GitHub: github.com/abeerdeveloper
- Email: abeerawan555@gmail.com

