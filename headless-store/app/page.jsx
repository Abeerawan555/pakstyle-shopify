import Image from 'next/image';
import { Suspense } from 'react';
import { absolute, jsonLd, pageMetadata, siteDescription } from '../lib/seo.mjs';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { categories, art } from '../lib/catalog.mjs';
import { getCatalog } from '../lib/products';
import ProductGrid from '../components/ProductGrid';
import Hero from '../components/Hero';
import Reveal from '../components/Reveal';
import RecentlyViewed from '../components/RecentlyViewed';

export const metadata = pageMetadata('/', null, siteDescription);

const website = {
  '@context': 'https://schema.org', '@type': 'WebSite',
  name: 'PakStyle', url: absolute('/'), description: siteDescription,
};

function Heading({ children, href, link }) {
  return <div className="section-title"><h2>{children}</h2>
    <Link className="text-link" href={href}>{link} <ArrowUpRight size={17}/></Link>
  </div>;
}

async function Shelf({ offset }) {
  const items = await getCatalog();
  return <ProductGrid products={items.slice(offset, offset + 4)} />;
}

function ShelfLoading() {
  return <div className="loading" aria-label="Loading products" role="status">
    <div className="product-grid">{[1,2,3,4].map(i => <div key={i} />)}</div>
  </div>;
}

export default function HomePage() {
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(website) }}/>
    <Hero />
    <section className="wrap section categories">
      <Heading href="/products" link="Shop all">Shop by category</Heading>
      <div className="tiles">
        {categories.map(([id, name]) => <Link key={id} href={'/collections/' + id} className="tile">
          <Image src={art(id)} fill alt="" sizes="(max-width: 900px) 46vw, 23vw" />
          <div><h3>{name}</h3><ArrowUpRight size={26} /></div>
        </Link>)}
      </div>
    </section>
    <Reveal className="wrap section">
      <Heading href="/collections/new-arrivals" link="View all">New arrivals</Heading>
      <Suspense fallback={<ShelfLoading />}><Shelf offset={0} /></Suspense>
    </Reveal>
    <Reveal className="campaigns section">
      {[['calligraphy', 'Streetwear', 'Art in motion', 'streetwear'], ['tradition', 'Traditional wear', 'Timeless cuts', 'traditional-wear']]
        .map(([photo, label, title, group]) => <Link key={group} href={'/collections/' + group}>
          <Image src={art(photo)} alt="" fill sizes="(max-width: 680px) 100vw, 64vw" />
          <div><p className="eyebrow">{label}</p><h2>{title}</h2><span className="text-link">Shop the edit <ArrowRight size={18}/></span></div>
        </Link>)}
    </Reveal>
    <Reveal className="wrap section">
      <Heading href="/products" link="Shop all">The PakStyle picks</Heading>
      <Suspense fallback={<ShelfLoading />}><Shelf offset={4} /></Suspense>
    </Reveal>
    <RecentlyViewed wrap/>
    <Reveal className="heritage section" id="heritage">
      <div className="craft"><Image src="/editorial/craft.webp" alt="A textile artisan embroidering a floral motif by hand" fill sizes="(max-width: 680px) 100vw, 50vw" /></div>
      <div className="story">
        <p className="eyebrow">Our story</p>
        <h2>From Pakistan,<br/>with pride<span>.</span></h2>
        <p>The painted panels of a truck. The curve of an Urdu letter. The gold thread along a kurta collar.</p>
        <p>PakStyle brings these details of Pakistani life into everyday menswear, from the hoodie you reach for on the weekend to the waistcoat you wear to a wedding.</p>
        <Link className="text-link" href="/about">Read our story <ArrowRight size={18}/></Link>
      </div>
    </Reveal>
  </>;
}
