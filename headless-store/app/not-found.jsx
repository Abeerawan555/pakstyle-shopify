import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';

export default function NotFound() {
  return <div className="about-cover lost">
    <Image src="/editorial/lahore.webp" alt="" fill unoptimized/>
    <div className="wrap">
      <p className="eyebrow">404 · Page not found</p>
      <h1>Off the map<span>.</span></h1>
      <p>This page couldn’t be found.</p>
      <Link href="/products" className="button orange">Shop all <ArrowRight size={18}/></Link>
      <Link href="/" className="text-link">Back home</Link>
    </div>
  </div>;
}
