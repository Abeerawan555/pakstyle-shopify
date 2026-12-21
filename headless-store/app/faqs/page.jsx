import { pageMetadata } from '../../lib/seo.mjs';
import GuidePage from '../../components/GuidePage';
import FAQs from '../../components/FAQs';
export const metadata = pageMetadata('/faqs', 'FAQs',
  'Find answers about the demo bag, sizing, availability and disabled checkout.');
export default function Questions() {
  return <GuidePage title="FAQs" photo="streetwear"><h2>Frequently asked</h2><FAQs/></GuidePage>;
}
