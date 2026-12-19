import GuidePage from '../../components/GuidePage';
import FAQs from '../../components/FAQs';
export const metadata = { title: 'FAQs' };
export default function Questions() {
  return <GuidePage title="FAQs" photo="streetwear"><h2>Frequently asked</h2><FAQs/></GuidePage>;
}
