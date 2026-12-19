'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Info } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { changeBag, demoTotals, MAX_DEMO_QTY, recentHandles, restoreBag } from '../lib/shopping.mjs';

const Shopping = createContext(null);
export const useShopping = () => useContext(Shopping);
const bagKey = 'pakstyle.demo-bag.v1';
const recentKey = 'pakstyle.recent.v1';

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function write(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)); return true; } catch { return false; }
}

function Toast({ message, warning }) {
  const [target, setTarget] = useState(null);
  useEffect(() => {
    const dialog = Array.from(document.querySelectorAll('dialog[open]')).at(-1);
    setTarget(dialog?.querySelector('.bag-caption') || dialog || document.body);
  }, []);
  const Icon = warning ? Info : Check;
  return target && createPortal(<div className="toast" role="status"><Icon size={18}/>{message}</div>, target);
}

export default function ShoppingProvider({ items, children }) {
  const pathname = usePathname();
  const [bag, setBag] = useState(null);
  const [recent, setRecent] = useState([]);
  const [panel, setPanel] = useState(null);
  const [notice, setNotice] = useState(null);
  const stored = useRef([]);
  const timer = useRef();
  const sequence = useRef(0);
  const notify = useCallback((message, warning = false) => {
    clearTimeout(timer.current);
    setNotice({ message, warning, id: ++sequence.current });
    timer.current = setTimeout(() => setNotice(null), 2800);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { setPanel(null); }, [pathname]);
  useEffect(() => {
    function load(event) {
      if (!event?.key || event.key === bagKey) {
        stored.current = restoreBag(read(bagKey), items);
        setBag(stored.current);
      }
      if (!event?.key || event.key === recentKey) setRecent(recentHandles(read(recentKey)));
    }
    load();
    window.addEventListener('storage', load);
    return () => window.removeEventListener('storage', load);
  }, [items]);
  const remember = useCallback(handle => {
    setRecent(previous => recentHandles([handle, ...previous]));
  }, []);
  useEffect(() => {
    if (bag && recent.length) write(recentKey, recent);
  }, [bag, recent]);

  function update(handle, size, quantity, message) {
    const next = changeBag(stored.current, items, handle, size, quantity);
    if (next === stored.current) return false;
    stored.current = next;
    setBag(next);
    if (!write(bagKey, next)) notify('Bag available for this visit only', true);
    else if (message) notify(message);
    return true;
  }
  function addDemo(item, size) {
    if (!item.preview || !bag) return;
    const row = stored.current.find(r => r.handle === item.handle && r.size === size);
    if (row?.quantity === MAX_DEMO_QTY) return notify('Demo quantity limit reached', true);
    if (update(item.handle, size, (row?.quantity || 0) + 1, 'Added to demo bag')) setPanel('bag');
  }
  const demo = demoTotals(bag || [], items);
  return <Shopping.Provider value={{ items, ready: !!bag, demo, addDemo, update, recent,
    remember, notify, panel, setPanel }}>
    {children}
    {notice && <Toast key={notice.id} {...notice}/>}
  </Shopping.Provider>;
}
