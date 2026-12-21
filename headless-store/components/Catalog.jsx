'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronDown, Heart, Search, SlidersHorizontal, X } from 'lucide-react';
import { categories, categoryName, filterCatalog, money, searchCatalog, sizes } from '../lib/catalog.mjs';
import { refine } from '../lib/shopping.mjs';
import { useWishlist } from '../context/Wishlist';
import ProductGrid from './ProductGrid';
import SearchBar from './SearchBar';
import Dialog from './Dialog';

const empty = { groups: [], selected: [], min: '', max: '' };
const toggle = (arr, value) => arr.includes(value) ? arr.filter(v => v !== value) : [...arr, value];

function FilterDrawer({ initial, list, apply, close }) {
  const [draft, set] = useState(initial);
  const invalid = draft.min !== '' && draft.max !== '' && +draft.min > +draft.max;
  const count = invalid ? 0 : refine(list, draft).length;
  return <Dialog type="drawer filters" label="Filters" close={close}>
    <h2>Filters<span>.</span></h2>
    <form onSubmit={e => { e.preventDefault(); if (!invalid) { apply(draft); close(); } }}>
      <fieldset><legend>Category</legend>
        {categories.map(([id, name]) => <label key={id}>
          <input type="checkbox" checked={draft.groups.includes(id)}
            onChange={() => set({ ...draft, groups: toggle(draft.groups, id) })} />
          {name}<small>{list.filter(p => p.groups.includes(id)).length}</small>
        </label>)}
      </fieldset>
      <fieldset><legend>Price range (USD)</legend>
        <div className="bounds">{['min', 'max'].map(key =>
          <label key={key}>{key === 'min' ? 'Minimum' : 'Maximum'}
            <input type="number" min="0" step="0.01" inputMode="decimal" value={draft[key]}
              onChange={e => set({ ...draft, [key]: e.target.value })} placeholder={key === 'min' ? '0' : 'Any'} />
          </label>)}</div>
        {invalid && <p role="alert">Minimum must be below or equal to maximum.</p>}
      </fieldset>
      <fieldset><legend>Size</legend>
        <div className="size-list">{sizes.map(size => <button type="button" key={size}
          onClick={() => set({ ...draft, selected: toggle(draft.selected, size) })}
          aria-pressed={draft.selected.includes(size)}>{size}</button>)}</div>
        <p>Preview sizes don’t indicate stock.</p>
      </fieldset>
      <div className="apply">
        <button className="button" disabled={invalid}>Show {count} {count === 1 ? 'piece' : 'pieces'}</button>
        <button type="button" onClick={() => set(empty)} className="text-link">Reset filters</button>
      </div>
    </form>
  </Dialog>;
}

export default function Catalog({ items, group = '', mode = 'catalog', query = '', title }) {
  const [sort, setSort] = useState('featured');
  const [open, setOpen] = useState(false);
  const [filters, set] = useState(empty);
  const { saved } = useWishlist();
  const searching = mode === 'search';
  const wishlist = mode === 'wishlist';
  const list = wishlist ? items.filter(p => saved?.includes(p.handle)) :
    searching && query ? searchCatalog(items, query) : group ? items.filter(p => p.groups.includes(group)) : items;
  const results = filterCatalog(refine(list, filters), '', sort);
  const heading = title || (wishlist ? 'My wishlist' : searching ? 'Search' : categoryName(group) || 'Shop all');
  const noSaved = wishlist && !list.length;
  const tags = [
    ...filters.groups.map(g => [categoryName(g), { groups: toggle(filters.groups, g) }]),
    ...filters.selected.map(s => ['Size ' + s, { selected: toggle(filters.selected, s) }]),
    ...(filters.min !== '' ? [['From ' + money(filters.min), { min: '' }]] : []),
    ...(filters.max !== '' ? [['Up to ' + money(filters.max), { max: '' }]] : []),
  ];
  return <div className="wrap catalog page">
    <p className="crumb"><Link href="/">Home</Link> / {group && <><Link href="/products">Shop all</Link> / </>}{heading}</p>
    <h1>{heading}<span>.</span></h1>
    {searching && <SearchBar query={query}/>}
    {searching && query && <p className="results" aria-live="polite">{results.length} {results.length === 1 ? 'result' : 'results'} for “{query}”</p>}
    {!!list.length && <>
      <div className="tools">
        <button className="filter-open" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <SlidersHorizontal size={16}/> Filters {tags.length ? '(' + tags.length + ')' : ''}
        </button>
        {!group && <div className="chips desktop-filters">
          {categories.map(([id, name]) => <button key={id} aria-pressed={filters.groups.includes(id)}
            onClick={() => set({ ...filters, groups: toggle(filters.groups, id) })}>{name}</button>)}
        </div>}
        {!(searching && query) && <span aria-live="polite">{results.length} {results.length === 1 ? 'piece' : 'pieces'}</span>}
        <label className="select"><select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort products">
          <option value="featured">Featured</option><option value="low">Price, low to high</option>
          <option value="high">Price, high to low</option><option value="name">Name, A to Z</option>
        </select><ChevronDown size={15}/></label>
      </div>
      {!!tags.length && <div className="active-tags">
        {tags.map(([name, change]) => <button key={name} aria-label={'Remove ' + name}
          onClick={() => set({ ...filters, ...change })}>{name}<X size={14}/></button>)}
        <button className="text-link" onClick={() => set(empty)}>Clear all</button>
      </div>}
    </>}
    {open && <FilterDrawer initial={filters} list={list} apply={set} close={() => setOpen(false)}/>}
    {wishlist && !saved ? <div className="skeleton line-skeleton" role="status" aria-label="Loading wishlist"/> :
      results.length ? <ProductGrid heading="h2" products={results}/> :
      <div className="empty">{noSaved ? <Heart/> : <Search/>}
        <h2>{noSaved ? 'Save your favourites' : 'No matching pieces'}</h2>
        <p>{noSaved ? 'Tap the heart on a piece to keep it here on this device.' :
          tags.length ? 'Remove a filter to see more pieces.' : 'Try a different style, color or category.'}</p>
        {!!tags.length ? <button className="button" onClick={() => set(empty)}>Clear filters</button> :
          <Link className="button" href="/products">Shop all <ArrowRight size={18}/></Link>}
        {searching && !tags.length && <div className="chips">{['Kurta','Hoodie','Joggers'].map(q =>
          <Link key={q} href={'/search?q=' + q}>{q}</Link>)}</div>}
      </div>}
  </div>;
}
