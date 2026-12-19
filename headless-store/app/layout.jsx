import '@fontsource/anton/latin-400.css';
import '@fontsource-variable/dm-sans';
import './globals.css';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { CartProvider } from '../context/CartContext';
import { WishlistProvider } from '../context/Wishlist';

export const metadata = {
  title: { default: 'PakStyle — Pakistani Streetwear', template: '%s — PakStyle' },
  description: 'Explore Pakistani menswear, from Lahore-inspired streetwear and embroidered outerwear to timeless kurta sets.',
  icons: { icon: '/favicon.ico', apple: '/icon.png' },
};

export default function RootLayout({ children }) {
  return <html lang="en"><body id="top">
    <a className="skip" href="#main">Skip to content</a>
    <CartProvider><WishlistProvider>
      <Header />
      <main id="main">{children}</main>
      <Footer />
    </WishlistProvider></CartProvider>
  </body></html>;
}
