'use client';

// The website's motion layer: sections rise in as they scroll into view, the hero invoice tilts
// toward the pointer, and the green close panel carries a soft light that follows it.
// Everything is visible without this script, and none of it runs when the visitor asks for reduced motion.

import { useEffect } from 'react';

const REVEAL = [
  '.mk-head',
  '.mk-demo',
  '.mk-facts > div',
  '.mk-board-copy > *',
  '.mk-photos > li',
  '.mk-credits',
  '.mk-split-copy > *',
  '.mk-rows > div',
  '.mk-cta',
  '.mk-doc-head',
  '.mk-prose > *',
].join(', ');

export function Motion() {
  useEffect(() => {
    const root = document.documentElement;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cleanups: (() => void)[] = [];

    // Scroll reveals, staggered among siblings.
    if ('IntersectionObserver' in window) {
      const els = Array.from(document.querySelectorAll<HTMLElement>(REVEAL));
      const io = new IntersectionObserver(
        (entries) => entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }),
        { rootMargin: '0px 0px -8% 0px', threshold: 0.1 },
      );
      els.forEach((el) => {
        const index = el.parentElement ? Array.from(el.parentElement.children).indexOf(el) : 0;
        el.style.setProperty('--rd', `${Math.min(Math.max(index, 0), 5) * 70}ms`);
        el.setAttribute('data-reveal', '');
        io.observe(el);
      });
      root.classList.add('js');
      cleanups.push(() => io.disconnect());
    }

    // Pointer effects, only where there is a mouse.
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
        let frame = 0;
        const move = (e: PointerEvent) => {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(() => {
            const r = el.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - 0.5;
            const y = (e.clientY - r.top) / r.height - 0.5;
            el.style.setProperty('--ry', `${(x * 8).toFixed(2)}deg`);
            el.style.setProperty('--rx', `${(-y * 6).toFixed(2)}deg`);
          });
        };
        const leave = () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerleave', leave);
        cleanups.push(() => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); cancelAnimationFrame(frame); });
      });

      document.querySelectorAll<HTMLElement>('[data-spot]').forEach((el) => {
        const move = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          el.style.setProperty('--mx', `${e.clientX - r.left}px`);
          el.style.setProperty('--my', `${e.clientY - r.top}px`);
        };
        el.addEventListener('pointermove', move);
        cleanups.push(() => el.removeEventListener('pointermove', move));
      });
    }

    return () => {
      cleanups.forEach((fn) => fn());
      root.classList.remove('js');
    };
  }, []);

  return null;
}
