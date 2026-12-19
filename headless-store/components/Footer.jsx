'use client';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUp } from 'lucide-react';
import { collections } from '../lib/catalog.mjs';

export const email = 'support@pakstyle.pk';

export default function Footer() {
  function subscribe(event) {
    event.preventDefault();
    const address = new FormData(event.currentTarget).get('email').trim();
    window.location.href = 'mailto:' + email + '?subject=PakStyle%20newsletter&body=' +
      encodeURIComponent('Please sign me up for PakStyle collection updates at ' + address + '.');
  }
  return <footer>
    <div className="newsletter"><div className="wrap">
      <div><h2>First to know<span>.</span></h2><p>New drops, behind the scenes and stories from Pakistan.</p></div>
      <form onSubmit={subscribe}>
        <div><input type="email" name="email" placeholder="Your email address" aria-label="Email for newsletter" required maxLength={254}/>
        <button>Sign up <ArrowRight size={19}/></button></div>
        <small>Send your signup request through your email app.</small>
      </form>
    </div></div>
    <div className="wrap footer-grid">
      <div><Link href="/" className="logo"><Image alt="PakStyle" src="/pakstyle-logo-light.svg" unoptimized width={210} height={50}/></Link>
        <p>Pakistani menswear.<br/>Designed for the everyday.</p></div>
      <div><h3>Shop</h3><Link href="/products">All products</Link>
        {collections.map(([id, label]) => <Link key={id} href={'/collections/' + id}>{label}</Link>)}</div>
      <div><h3>Explore</h3>
        <Link href="/about">About us</Link><Link href="/search">Search</Link>
        <Link href="/wishlist">Wishlist</Link><Link href="/cart">Shopping bag</Link></div>
      <div><h3>Customer care</h3><Link href="/contact">Contact us</Link><Link href="/faqs">FAQs</Link>
        <Link href="/size-guide">Size guide</Link><Link href="/shipping-returns">Shipping &amp; returns</Link>
        <a href={'mailto:' + email}>{email}</a></div>
    </div>
    <div className="wrap fine-print"><span>© {new Date().getFullYear()} PakStyle</span><span>Pakistan · USD $</span>
      <a href="#top">Back to top <ArrowUp size={15}/></a></div>
  </footer>;
}
