import Link from 'next/link';

export default function NotFound() {
  return <div className="wrap empty page"><p className="eyebrow">404</p>
    <h1>Off the rack<span>.</span></h1><p>We couldn’t find that page.</p>
    <Link href="/products" className="button">Explore the collection</Link>
  </div>;
}
