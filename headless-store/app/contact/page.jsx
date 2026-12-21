import { pageMetadata } from '../../lib/seo.mjs';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import SizeGuide from '../../components/SizeGuide';
import FAQs from '../../components/FAQs';

export const metadata = pageMetadata('/contact', 'Contact',
  'Contact the PakStyle studio about clothing, sizing, fabrics and the demo collection.');

export default function Contact() {
  return <div className="wrap page contact">
    <p className="crumb"><Link href="/">Home</Link> / Contact</p>
    <div className="contact-grid">
      <div><h1>Get in touch<span>.</span></h1>
        <p>For sizing, materials and collection enquiries, email the studio in Abbottabad, Pakistan.</p>
        <a className="text-link" href="mailto:support@pakstyle.pk">support@pakstyle.pk <ArrowUpRight size={20}/></a>
      </div>
      <div>
        <section id="faq"><h2>Frequently asked</h2><FAQs limit={3}/><Link className="text-link" href="/faqs">All FAQs <ArrowUpRight size={17}/></Link></section>
        <section id="sizing"><SizeGuide /></section>
      </div>
    </div>
  </div>;
}
