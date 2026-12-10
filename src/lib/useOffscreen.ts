import { useEffect, useState } from 'react';

/** Whether an element has scrolled out of view, under the top bar included. False where the browser can't say. */
export function useOffscreen(element: Element | null): boolean {
  // Remember which element the answer was about, so a replaced element starts as on screen
  const [seen, setSeen] = useState<{ element: Element; offscreen: boolean }>();
  useEffect(() => {
    if (!element || typeof IntersectionObserver === 'undefined') return;
    // The top 64 px are behind the top bar
    const observer = new IntersectionObserver(([entry]) => setSeen({ element, offscreen: !entry?.isIntersecting }), {
      rootMargin: '-64px 0px 0px 0px',
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return seen?.element === element && seen?.offscreen === true;
}
