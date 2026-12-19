import { Plus } from 'lucide-react';

const questions = [
  ['Can I order a preview piece?', 'No. You can try the demo bag, but payment and order placement are disabled.'],
  ['Does adding an item reserve it?', 'No. The demo bag is a shopping preview and makes no changes to inventory.'],
  ['Where are my selections saved?', 'The demo bag, wishlist and recently viewed pieces are stored in this browser when local storage is available. Clearing site data removes them.'],
  ['Which currency do you use?', 'The PakStyle collection is priced in US dollars (USD).'],
  ['How do I choose a size?', 'Use the measuring tips in the size guide. Preview sizes are options for exploring a look. Exact garment measurements have not been confirmed.'],
  ['Can I get delivery or make a return?', 'No products ship from this preview. Shipping rates, delivery times and return terms have not been confirmed.'],
  ['How can I ask about a piece?', 'Send the style name and your question to support@pakstyle.pk.'],
];

export default function FAQs({ limit = questions.length }) {
  return <>{questions.slice(0, limit).map(([q, a]) => <details key={q}>
    <summary>{q}<Plus/></summary><p>{a}</p>
  </details>)}</>;
}
