import { findTarget, MOTION } from '@/lib/motionTargets';
import { useEffect, useRef } from 'react';
import { bigWin, burstCoins, countUp, haptic, stampSeal } from '@/lib/motion';
import { formatMoney } from '@/lib/money';

/**
 * The moment a hand becomes a win: the 胡 seal stamps onto the winning tile, the amount counts up, coins burst from it (from the top bar's payout if the card is
 * off screen), and the phone gives a longer buzz. Only on the change, so coming back to
 * a hand that already won celebrates nothing.
 */
export function useCelebration(won: boolean, atLimit = false) {
  const hadWon = useRef(won);
  useEffect(() => {
    if (won && !hadWon.current) {
      haptic('win');
      burstCoins(findTarget(MOTION.pillPayout) ?? findTarget(MOTION.payoutAmount));
      stampSeal(findTarget(MOTION.winningSeal));
      const amount = findTarget(MOTION.payoutFigure);
      if (amount) countUp(amount, Number(amount.dataset.cents), formatMoney);
    }
    hadWon.current = won;
  }, [won]);

  // A hand that reaches the tai limit gets more, on top: when it wins that way, or a change lifts it there
  const big = won && atLimit;
  const wasBig = useRef(big);
  useEffect(() => {
    if (big && !wasBig.current) bigWin(findTarget(MOTION.payoutCard));
    wasBig.current = big;
  }, [big]);
}
