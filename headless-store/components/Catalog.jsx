'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ChevronDown, Heart, Search, SlidersHorizontal } from 'lucide-react';
import { categories, filterCatalog, categoryName, searchCatalog } from '../lib/catalog.mjs';
import { useWishlist } from '../context/Wishlist';
import ProductGrid from './ProductGrid';

export default function Catalog({ items, group = '', mode = 'catalog', query = '', title }) {
  const [sort, setSort] = useState('featured');
  const router = useRouter();
  const [filter, setFilter] = useState(group === 'new-arrivals' ? '' : group);
  const { saved } = useWishlist();
  const searching = mode === 'search';
  const wishlist = mode === 'wishlist';
  const list = wishlist ? items.filter(p => saved?.includes(p.handle)) :
    searching && query ? searchCatalog(items, query) : items;
  const results = filterCatalog(list, filter, sort);
  const heading = title || (wishlist ? 'My wishlist' : searching ? 'Search' : categoryName(group) || 'Shop all');
  function filterBy(value) {
    if (group && group !== 'new-arrivals') {
      router.push(value ? '/collections/' + value : '/products');
    } else {
      setFilter(value);
    }
  }
  const noSaved = wishlist && !list.length;
  return <div className="wrap catalog page">
    <p className="crumb"><Link href="/">Home</Link> / {heading}</p>
    <h1>{heading}<span>.</span></h1>
    {searching && <form action="/search" className="search-form">
      <Search size={22}/><input name="q" type="search" aria-label="Search products" maxLength={120} placeholder="Enter a query" defaultValue={query}/>
      <button className="icon" aria-label="Search catalog"><ArrowRight /></button>
    </form>}
    {searching && query && <p className="results" aria-live="polite">{results.length} {results.length === 1 ? 'result' : 'results'} for “{query}”</p>}
    {!!list.length && <div className="tools">
      <div className="chips desktop-filters">{[['', 'All'], ...categories].map(([id, name]) =>
        <button key={id} aria-pressed={filter === id} onClick={() => filterBy(id)}>{name}</button>)}</div>
      <label className="select mobile-filter"><SlidersHorizontal size={17}/>
        <select value={filter} onChange={e => filterBy(e.target.value)} aria-label="Filter category">
          <option value="">All categories</option>{categories.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select><ChevronDown size={14}/></label>
      <span aria-live="polite">{results.length} {results.length === 1 ? 'piece' : 'pieces'}</span>
      <label className="select"><select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort products">
        <option value="featured">Featured</option><option value="low">Price, low to high</option>
        <option value="high">Price, high to low</option><option value="name">Name, A to Z</option>
      </select><ChevronDown size={15}/></label>
    </div>}
    {wishlist && !saved ? <p className="empty" role="status">Loading your wishlist…</p> :
      results.length ? <ProductGrid products={results} /> :
      <div className="empty">{noSaved ? <Heart/> : <Search/>}
        <h2>{noSaved ? 'Save your favourites' : 'No matching pieces'}</h2>
        <p>{noSaved ? 'Tap the heart on a piece to keep it here on this device.' :
          'Try another style, colour or category.'}</p>
        {filter ? <button className="button" onClick={() => setFilter('')}>Clear filter</button> :
          <Link className="button" href="/products">Shop all <ArrowRight size={18}/></Link>}
      </div>}
  </div>;
}
