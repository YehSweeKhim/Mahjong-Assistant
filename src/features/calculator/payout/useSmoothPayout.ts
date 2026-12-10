import { findTarget, MOTION } from '@/lib/motionTargets';
import { useLayoutEffect, useRef } from 'react';
import { easeHeight } from '@/lib/motion';

/**
 * The payout card is a different size waiting for tiles, saying a hand isn't a win, and showing what it pays.
 * When it goes from one to another it eases to the new height, and so does what is under it. `stage` says which
 * it is; leave it out where the card doesn't change this way.
 */
export function useSmoothPayout(stage: string | undefined) {
  const before = useRef<{ stage?: string; height: number }>({ height: 0 });
  // After every render, to know how tall the card was when the next one changes it
  useLayoutEffect(() => {
    const card = findTarget(MOTION.payout);
    if (!card) return;
    const height = card.offsetHeight;
    if (stage && before.current.stage && stage !== before.current.stage) easeHeight(card, before.current.height);
    before.current = { stage, height };
  });
}
