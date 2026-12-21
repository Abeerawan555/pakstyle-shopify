import { pageMetadata } from '../../lib/seo.mjs';
import GuidePage from '../../components/GuidePage';
export const metadata = pageMetadata('/shipping-returns', 'Shipping & returns',
  'Read what the PakStyle demo does and why it does not accept orders, ship products or process returns.');

export default function Shipping() {
  return <GuidePage title="Shipping & returns" photo="outerwear">
    <h2>Before you shop</h2>
    <p>This collection is a preview. Adding a piece to the demo bag saves a selection on your device. It doesn’t reserve stock or place an order.</p>
    <h3>Shipping</h3>
    <p>No orders are dispatched from this preview. Shipping destinations, fees and delivery times haven’t been confirmed.</p>
    <h3>Returns &amp; exchanges</h3>
    <p>There’s nothing to return from a demo bag. You can change quantities or remove a piece at any time. No return window or exchange terms have been confirmed for future orders.</p>
    <p>For questions, contact <a href="mailto:support@pakstyle.pk">support@pakstyle.pk</a>.</p>
  </GuidePage>;
}
