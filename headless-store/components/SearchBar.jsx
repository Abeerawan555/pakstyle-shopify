'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Search } from 'lucide-react';
import { useShopping } from '../context/Shopping';
import { money, searchCatalog } from '../lib/catalog.mjs';

export default function SearchBar({ query = '', close }) {
  const { items } = useShopping();
  const [text, setText] = useState(query);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const id = useId();
  const router = useRouter();
  const term = text.trim();
  const matches = term ? searchCatalog(items, term) : [];
  const suggestions = matches.slice(0, 4);
  const showing = open && !!term;
  function hide() { setOpen(false); setActive(-1); }
  function submit(e) {
    e.preventDefault();
    const chosen = showing && suggestions[active];
    if (!chosen && !term) return;
    hide();
    close?.();
    router.push(chosen ? '/products/' + chosen.handle : '/search?q=' + encodeURIComponent(term));
  }
  function keys(e) {
    if (e.key === 'Escape' && showing) {
      e.preventDefault(); e.stopPropagation(); hide(); return;
    }
    if (!suggestions.length || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    setOpen(true);
    setActive(i => e.key === 'ArrowDown' ? (i + 1) % suggestions.length :
      i < 1 ? suggestions.length - 1 : i - 1);
  }
  return <div className="search-control" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) hide(); }}>
    <form className="search-form" onSubmit={submit} role="search">
      <Search size={20}/>
      <input type="search" value={text} name="q" maxLength={120} role="combobox" aria-controls={id}
        aria-autocomplete="list" aria-expanded={showing} aria-label="Search products" autoComplete="off"
        aria-activedescendant={showing && active >= 0 ? id + '-' + active : undefined}
        onChange={e => { setText(e.target.value); setActive(-1); setOpen(true); }} onKeyDown={keys}
        onFocus={() => setOpen(true)} placeholder={close ? 'Search the collection' : 'Enter a query'} required />
      <button className="icon" aria-label="Show results"><ArrowRight/></button>
    </form>
    {showing && <div className="suggestions">
      <div role="listbox" id={id} aria-label="Suggested products">
        {suggestions.map((item, index) => <Link key={item.handle} href={'/products/' + item.handle}
          role="option" tabIndex={-1} aria-selected={active === index} id={id + '-' + index}
          onMouseDown={e => e.preventDefault()} onClick={() => { hide(); close?.(); }}>
          <Image src={item.image} width={52} height={52} alt="" unoptimized/>
          <span>{item.title}</span><strong>{money(item.price)}</strong>
        </Link>)}
      </div>
      {matches.length ? <Link className="text-link" onClick={() => { hide(); close?.(); }}
        href={'/search?q=' + encodeURIComponent(term)}>See all results ({matches.length}) <ArrowRight size={16}/></Link> :
        <p role="status">No matches. Try “kurta” or “truck art”.</p>}
    </div>}
    {close && !term && <><p className="small-title">Explore</p>
      <div className="chips">{['Truck art', 'Kurta', 'Hoodie', 'Joggers'].map(q =>
        <Link href={'/search?q=' + encodeURIComponent(q)} key={q} onClick={close}>{q}</Link>)}</div></>}
  </div>;
}
