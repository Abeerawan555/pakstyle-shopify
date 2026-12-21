import localFont from 'next/font/local';
import { origin, siteTitle, siteDescription } from '../lib/seo.mjs';
import './globals.css';
import './shopping.css';
import ShoppingProvider from '../context/Shopping';
import ShoppingOverlays from '../components/CartDrawer';
import { getCatalog } from '../lib/products';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { CartProvider } from '../context/CartContext';
import { WishlistProvider } from '../context/Wishlist';

const display = localFont({
  src: '../node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2',
  variable: '--anton', weight: '400', display: 'swap',
});
const body = localFont({
  src: '../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2',
  variable: '--dm-sans', weight: '100 1000', display: 'swap',
});

export const metadata = {
  metadataBase: new URL(origin),
  title: { default: siteTitle, template: '%s — PakStyle' },
  description: siteDescription,
  icons: { icon: '/favicon.ico', apple: '/icon.png' },
};

export default async function RootLayout({ children }) {
  const items = await getCatalog();
  return <html lang="en" className={display.variable + ' ' + body.variable}><body id="top">
    <a className="skip" href="#main">Skip to content</a>
    <CartProvider><ShoppingProvider items={items}><WishlistProvider>
      <Header />
      <main id="main" tabIndex={-1}>{children}</main>
      <Footer />
      <ShoppingOverlays/>
    </WishlistProvider></ShoppingProvider></CartProvider>
  </body></html>;
}
