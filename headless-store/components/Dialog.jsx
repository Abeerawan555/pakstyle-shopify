'use client';
import { useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Dialog({ label, type = '', close, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog.showModal();
    (dialog.querySelector('input[type="search"]') || dialog.querySelector('.dismiss'))?.focus({ preventScroll: true });
    return () => {
      dialog.close();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  return <dialog ref={ref} className={'dialog ' + type} aria-label={label}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); close(); }}
    onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <div className="dialog-body">
      <button className="icon dismiss" aria-label="Close" onClick={close}><X /></button>
      {children}
    </div>
  </dialog>;
}
