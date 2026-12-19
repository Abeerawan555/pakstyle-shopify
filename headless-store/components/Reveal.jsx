'use client';
import { useEffect, useRef } from 'react';

export default function Reveal({ children, className = '', id }) {
  const ref = useRef(null);
  useEffect(() => {
    const element = ref.current;
    if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches ||
      element.getBoundingClientRect().top <= window.innerHeight) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        element.classList.add('entered');
        observer.disconnect();
      }
    }, { rootMargin: '100px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <section ref={ref} id={id} className={'reveal ' + className}>{children}</section>;
}
