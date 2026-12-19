'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useContext, useEffect, useState, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Search, Heart, ShoppingBag, Menu, ChevronDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import { CartContext } from '../context/CartContext';
import { useWishlist } from '../context/Wishlist';
import { categories } from '../lib/catalog.mjs';
import Dialog from './Dialog';

const nav = [
  ['New Arrivals', '/collections/new-arrivals'],
  ['Streetwear', '/collections/streetwear'],
  ['Traditional Wear', '/collections/traditional-wear'],
  ['Our Story', '/#heritage'],
];

export default function Header() {
  const { itemCount } = useContext(CartContext);
  const { saved } = useWishlist();
  const [panel, setPanel] = useState('');
  const pathname = usePathname();
  const router = useRouter();
  const shop = useRef(null);
  function close() { setPanel(''); }
  useEffect(() => {
    const outside = e => { if (!shop.current?.contains(e.target)) setPanel(v => v === 'shop' ? '' : v); };
    const escape = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, []);
  useEffect(close, [pathname]);
  function search(event) {
    event.preventDefault();
    const q = new FormData(event.currentTarget).get('q').trim();
    if (q) { close(); router.push('/search?q=' + encodeURIComponent(q)); }
  }
  const logo = <Link href="/" className="logo" aria-label="PakStyle home" onClick={close}>
    <Image src="/pakstyle-logo.svg" alt="PakStyle" width={210} height={50} unoptimized />
  </Link>;
  return <>
    <Link href="/collections/new-arrivals" className="announcement">
      <span className="spark">✦</span> Pakistani streetwear <i /> Explore new arrivals <ArrowRight size={14} />
    </Link>
    <header className="mast">
      <div className="wrap mast-row">
        <button className="icon menu" aria-label="Open menu" onClick={() => setPanel('menu')}><Menu /></button>
        {logo}
        <nav className="desktop-nav" aria-label="Main">
          <div className="shop-nav" ref={shop}>
            <button aria-expanded={panel === 'shop'} onClick={() => setPanel(panel === 'shop' ? '' : 'shop')}>
              Shop <ChevronDown size={15} />
            </button>
            {panel === 'shop' && <div className="popover">
              <Link href="/products" onClick={close}>Shop all <ArrowUpRight size={17}/></Link>
              {categories.map(([id, name]) => <Link href={'/collections/' + id} onClick={close} key={id}>{name}</Link>)}
            </div>}
          </div>
          {nav.map(([label, href]) => <Link key={label} href={href} aria-current={pathname === href ? 'page' : undefined}>{label}</Link>)}
        </nav>
        <div className="actions">
          <button className="icon" aria-label="Search" onClick={() => setPanel('search')}><Search /></button>
          <Link className="icon" href="/wishlist" aria-label="Wishlist"><Heart />
            {!!saved?.length && <span className="count">{saved.length}</span>}</Link>
          <Link className="icon" href="/cart" aria-label="Cart"><ShoppingBag />
            {itemCount > 0 && <span className="count">{itemCount}</span>}</Link>
        </div>
      </div>
      {panel === 'menu' && <Dialog label="Navigation" type="drawer" close={close}>
        {logo}
        <nav aria-label="Mobile" onClick={close}>
          {[['Shop all', '/products'], nav[0], ...categories.map(([id, name]) => [name, '/collections/' + id]),
            nav[3], ['Wishlist', '/wishlist'], ['Contact', '/contact']].map(([label, href]) =>
            <Link href={href} key={label}>{label} <ArrowUpRight size={19}/></Link>)}
        </nav>
      </Dialog>}
      {panel === 'search' && <Dialog label="Search" type="search-panel" close={close}>
        <h2>Search PakStyle</h2>
        <form className="search-form" onSubmit={search}>
          <Search size={20}/><input type="search" name="q" aria-label="Search products" maxLength={120} placeholder="Search the collection" required />
          <button className="icon" aria-label="Show results"><ArrowRight /></button>
        </form>
        <p className="small-title">Explore</p>
        <div className="chips">{['Truck art', 'Kurta', 'Hoodie', 'Joggers'].map(q =>
          <Link href={'/search?q=' + encodeURIComponent(q)} key={q} onClick={close}>{q}</Link>)}</div>
      </Dialog>}
    </header>
  </>;
}
