import { useLayoutEffect, useRef } from 'react';

/** Move the thumb under the chosen option, or take it away when nothing is chosen */
function place(thumb: HTMLElement | null, selector: string) {
  const track = thumb?.parentElement;
  if (!thumb || !track) return;
  const chosen = track.querySelector<HTMLElement>(selector);
  // Nothing chosen (Table settings has no tab of its own): no pill, rather than one left on the last choice
  if (!chosen?.offsetWidth) {
    delete track.dataset.thumb;
    return;
  }
  thumb.style.width = `${chosen.offsetWidth}px`;
  thumb.style.height = `${chosen.offsetHeight}px`;
  thumb.style.translate = `${chosen.offsetLeft}px ${chosen.offsetTop}px`;
  track.dataset.thumb = 'ready';
}

/**
 * The raised pill that slides to the chosen option of a segmented control that isn't Tabs (which has its own
 * indicator). Put it inside the control, with `selector` finding the chosen option among its siblings. Until it
 * can measure (and where there is no layout), the chosen option keeps its own raised style.
 */
export function SlidingThumb({ selector, className = '' }: { selector: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  // After every redraw, since the chosen option may have changed
  useLayoutEffect(() => place(ref.current, selector));
  // And when the control changes size, watched by one observer for as long as it is on screen
  useLayoutEffect(() => {
    const track = ref.current?.parentElement;
    if (!track || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => place(ref.current, selector));
    observer.observe(track);
    return () => observer.disconnect();
  }, [selector]);
  return <span ref={ref} className={`sliding-thumb ${className}`} aria-hidden="true" />;
}
