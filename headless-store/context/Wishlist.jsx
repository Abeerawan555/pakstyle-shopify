'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { useShopping } from './Shopping';
import { handles } from '../lib/catalog.mjs';

const key = 'pakstyle.wishlist.v1';
const Wishlist = createContext(null);
export const useWishlist = () => useContext(Wishlist);

export function WishlistProvider({ children }) {
  const { notify } = useShopping();
  const [saved, setSaved] = useState(null);
  useEffect(() => {
    function sync() {
      try {
        const values = JSON.parse(localStorage.getItem(key));
        setSaved(handles.filter(handle => Array.isArray(values) && values.includes(handle)));
      } catch { setSaved([]); }
    }
    sync();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  function toggle(handle) {
    if (!saved || !handles.includes(handle)) return;
    const next = saved.includes(handle) ? saved.filter(h => h !== handle) : [...saved, handle];
    setSaved(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      notify(next.includes(handle) ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch { notify('Wishlist updated for this visit only', true); }
  }
  return <Wishlist.Provider value={{ saved, toggle }}>{children}</Wishlist.Provider>;
}

export function SaveButton({ item }) {
  const { saved, toggle } = useWishlist();
  const on = saved?.includes(item.handle) ?? false;
  const label = (on ? 'Remove from wishlist' : 'Save to wishlist') + ' — ' + item.title;
  return <button className="save" onClick={() => toggle(item.handle)} aria-pressed={on}
    aria-label={label} title={label} disabled={!saved}>
    <Heart size={20} fill={on ? 'currentColor' : 'none'} />
  </button>;
}
