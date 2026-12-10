import { useEffect } from 'react';

/** How far a pressed tile leans towards the finger */
const TILT_DEGREES = 14;

/**
 * Elements marked data-tilt lean towards the pointer: this records where it is on them as CSS variables, and
 * motion.css does the rest (a sink while pressed, and on a mouse a lean and a sheen while hovering). One
 * listener for the whole page, so a tile needs only the attribute.
 */
export function useTilt() {
  useEffect(() => {
    const lean = (event: PointerEvent) => {
      const el = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-tilt]') : null;
      if (!el) return;
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) return;
      // -0.5 (left or top edge) to 0.5
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      el.style.setProperty('--tilt-x', `${-y * TILT_DEGREES}deg`);
      el.style.setProperty('--tilt-y', `${x * TILT_DEGREES}deg`);
      el.style.setProperty('--sheen-x', `${(x + 0.5) * 100}%`);
      el.style.setProperty('--sheen-y', `${(y + 0.5) * 100}%`);
    };
    document.addEventListener('pointerdown', lean, { passive: true });
    document.addEventListener('pointermove', lean, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', lean);
      document.removeEventListener('pointermove', lean);
    };
  }, []);
}
