'use client';
import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Dialog({ label, type = '', close, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    dialog.querySelector('input')?.focus();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className={'dialog ' + type} aria-label={label}
    onCancel={close} onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <div className="dialog-body">
      <button className="icon dismiss" aria-label="Close" onClick={close}><X /></button>
      {children}
    </div>
  </dialog>;
}
