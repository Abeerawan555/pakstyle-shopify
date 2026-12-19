export default function Loading() {
  return <div className="wrap page loading" role="status" aria-label="Loading collection">
    <div/><div className="product-grid">{[1,2,3,4].map(n => <div key={n} />)}</div>
  </div>;
}
