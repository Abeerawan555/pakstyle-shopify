'use client';

export default function StoreError({ reset, retry }) {
  return <div className="wrap page empty" role="alert"><h2>Something went wrong</h2>
    <p>We couldn’t load this page. Please try again.</p>
    <button className="button" onClick={reset || retry}>Try again</button>
  </div>;
}
