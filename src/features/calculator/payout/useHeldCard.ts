import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { findTarget, MOTION } from '@/lib/motionTargets';

/** Where the card sits above the hand rather than beside it (as in layout.css) */
const STACKED = '(max-width: 959px)';

/**
 * On a phone the payout card sits above the hand, so a change of its height slides the tiles out from under a
 * finger. While tiles in the hand are being tapped (to try 胡 on one, or to take one out), the card doesn't get
 * shorter, and where it has to get taller the page scrolls by as much. Anything else lets it fit what it says again.
 */
export function useHeldCard() {
  const [height, setHeight] = useState<number>();
  // The height it is held at now, which grows if the card has to
  const atLeast = useRef(0);
  useLayoutEffect(() => {
    const now = findTarget(MOTION.payoutCard)?.offsetHeight;
    if (height === undefined || now === undefined || now <= atLeast.current) return;
    if (window.matchMedia?.(STACKED).matches) window.scrollBy({ top: now - atLeast.current, behavior: 'instant' });
    atLeast.current = now;
    document.querySelector<HTMLElement>('[data-held-card]')?.style.setProperty('--held-card', `${now}px`);
  });
  return {
    held: height !== undefined,
    /** Call before a tap on a tile in the hand changes anything */
    hold: () => {
      const now = findTarget(MOTION.payoutCard)?.offsetHeight ?? 0;
      atLeast.current = Math.max(now, height === undefined ? 0 : atLeast.current);
      setHeight(atLeast.current);
    },
    release: () => setHeight(undefined),
    /** For the element around the card (see .workspace[data-held-card] in payout-card.css) */
    heldProps: height === undefined ? {} : { 'data-held-card': true, style: { '--held-card': `${height}px` } as CSSProperties },
  };
}
