'use client';

export default function StoreError({ retry }) {
  return (
    <div className="container" role="alert">
      <p>We couldn’t load this page. Please try again.</p>
      <button type="button" className="btn-accent" onClick={() => retry()}>Try again</button>
    </div>
  );
}
