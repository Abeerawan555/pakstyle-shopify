import { pageMetadata } from '../../lib/seo.mjs';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
export const metadata = pageMetadata('/about', 'About us',
  'Discover the Pakistani truck art, embroidery and calligraphy behind the PakStyle menswear collection.');

export default function About() {
  return <div className="about">
    <div className="about-cover">
      <Image src="/editorial/calligraphy.webp" alt="A calligraphy tee against the painted panels of a Pakistani truck" fill unoptimized fetchPriority="high" loading="eager"/>
      <div className="wrap"><p className="eyebrow">About PakStyle</p><h1>Our roots<span>.</span><br/>Our streets<span>.</span></h1></div>
    </div>
    <section className="heritage">
      <div className="story">
        <p className="eyebrow">The collection</p><h2>From road<br/>to wardrobe<span>.</span></h2>
        <p>Look closely at a decorated truck in Pakistan. Painted flowers sit beside script, geometric borders and bright strips of metal. The closer you get, the more there is to see.</p>
        <p>That mix of decoration and everyday utility runs through PakStyle. It shows up in the panels on a hoodie, the lettering on a tee and the quiet embroidery on a kurta cuff.</p>
        <Link href="/products" className="text-link">Explore all pieces <ArrowRight size={18}/></Link>
      </div>
      <div className="craft"><Image src="/editorial/craft.webp" alt="A close look at floral embroidery" fill sizes="(max-width: 680px) 100vw, 50vw"/></div>
    </section>
  </div>;
}
