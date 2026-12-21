import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

export default function GuidePage({ title, photo, children }) {
  return <div className="wrap page guide-page">
    <p className="crumb"><Link href="/">Home</Link> / {title}</p>
    <div className="guide-grid">
      <div className="guide-cover">
        <Image src={'/editorial/' + photo + '.webp'} alt="" fill sizes="(max-width: 720px) 100vw, 42vw" fetchPriority="high" loading="eager"/>
        <div><p className="eyebrow">PakStyle</p><h1>{title}<span>.</span></h1></div>
      </div>
      <div className="guide-copy">
        {children}
        <nav aria-label="More information">
          {Object.entries({ 'Size guide': '/size-guide', 'Shipping & returns': '/shipping-returns',
            FAQs: '/faqs', 'Contact us': '/contact' }).filter(([label]) => label !== title).map(([label, href]) =>
            <Link className="text-link" href={href} key={href}>{label}<ArrowUpRight size={15}/></Link>)}
        </nav>
      </div>
    </div>
  </div>;
}
