// The elements one part of the app animates and another draws, each under one name that both use. An animation
// that looks for something by a styling class breaks without a word when the class is renamed; a name from this
// list that is mistyped or removed doesn't type-check.

export const MOTION = {
  /** The Build hand / Quick tai switch */
  modeSwitch: 'mode-switch',
  /** The column holding the switch and whatever it shows */
  workColumn: 'work-column',
  /** The Compass, beside the hand */
  compass: 'compass',
  /** The tile last tapped in, where the flying copy lands */
  newestTile: 'newest-tile',
  /** The set last declared, likewise */
  newestSet: 'newest-set',
  /** The 胡 seal on the winning tile */
  winningSeal: 'winning-seal',
  /** The payout: the red card and the receipt together */
  payout: 'payout',
  /** The red card */
  payoutCard: 'payout-card',
  /** The line with the amount, where coins burst from */
  payoutAmount: 'payout-amount',
  /** The number itself, which counts up */
  payoutFigure: 'payout-figure',
  /** Who pays, which folds away on a phone */
  receipt: 'receipt',
  /** The amount in the top bar, shown while the card is off screen */
  pillPayout: 'pill-payout',
} as const;

export type MotionTarget = (typeof MOTION)[keyof typeof MOTION];

/** Put on the element: `<div {...target(MOTION.receipt)}>` */
export const target = (name: MotionTarget) => ({ 'data-motion': name });

/** The CSS selector for it, for an animation that finds its elements after redrawing */
export const targetSelector = (name: MotionTarget) => `[data-motion="${name}"]`;

export const findTarget = (name: MotionTarget) => document.querySelector<HTMLElement>(targetSelector(name));
