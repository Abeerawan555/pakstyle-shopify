import Link from 'next/link';
import { ArrowUpRight, Plus } from 'lucide-react';
import SizeGuide from '../../components/SizeGuide';

export const metadata = { title: 'Contact' };
const faqs = [
  ['Can I order a preview piece?', 'Preview styles are here to explore. Ordering is disabled until they are published and available. Save a favourite to your wishlist to find it again.'],
  ['Where are my favourites saved?', 'Your wishlist is stored in this browser on this device. Clearing your site data also clears your wishlist.'],
  ['Which currency do you use?', 'Our collection is priced in US dollars (USD).'],
  ['How do I ask about a particular piece?', 'Include the product name and your usual size in an email to the studio.'],
];

export default function Contact() {
  return <div className="wrap page contact">
    <p className="crumb"><Link href="/">Home</Link> / Contact</p>
    <div className="contact-grid">
      <div><h1>Get in touch<span>.</span></h1>
        <p>For sizing, materials and collection enquiries, email the studio in Abbottabad, Pakistan.</p>
        <a className="text-link" href="mailto:support@pakstyle.pk">support@pakstyle.pk <ArrowUpRight size={20}/></a>
      </div>
      <div>
        <section id="faq"><h2>Frequently asked</h2>{faqs.map(([q, a]) =>
          <details key={q}><summary>{q}<Plus/></summary><p>{a}</p></details>)}</section>
        <section id="sizing"><SizeGuide /></section>
      </div>
    </div>
  </div>;
}
