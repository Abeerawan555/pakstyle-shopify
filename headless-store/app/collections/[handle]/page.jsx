import { notFound } from 'next/navigation';
import Catalog from '../../../components/Catalog';
import { categoryName } from '../../../lib/catalog.mjs';
import { getCatalog } from '../../../lib/products';
import { shopifyFetch } from '../../../lib/shopify';
import { getCollectionByHandle } from '../../../lib/queries';

export default async function Collection({ params }) {
  const { handle } = await params;
  const items = await getCatalog();
  if (categoryName(handle)) return <Catalog key={handle} items={items} group={handle} />;
  const { data } = await shopifyFetch({ query: getCollectionByHandle, variables: { handle, first: 100 } });
  if (!data.collection) notFound();
  const matches = new Set(data.collection.products.edges.map(edge => edge.node.handle));
  return <Catalog key={handle} items={items.filter(p => matches.has(p.handle))} title={data.collection.title} />;
}
