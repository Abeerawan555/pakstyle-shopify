import { pageMetadata } from '../../lib/seo.mjs';
import GuidePage from '../../components/GuidePage';
import SizeGuide from '../../components/SizeGuide';
export const metadata = pageMetadata('/size-guide', 'Size guide',
  'Learn how to measure your chest, waist and inside leg. Product measurements are not yet confirmed.');
export default function Sizing() {
  return <GuidePage title="Size guide" photo="traditional-wear"><SizeGuide/></GuidePage>;
}
