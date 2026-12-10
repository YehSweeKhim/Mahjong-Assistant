import { useReducer, useState } from 'react';
import {
  calculateQuickPayout,
  clampToMaxTai,
  evaluateHand,
  INSTANT_KINDS,
  NO_INSTANT_PAYOUTS,
  type GuideExample,
  type InstantCounts,
  type Wind,
  type WinMethod,
  totalCollected,
} from '@/rules';
import type { DeviceSettings } from '@/lib/deviceSettings';
import { formatMoney } from '@/lib/money';
import { handReducer, INITIAL_HAND, playedHand } from './build-hand/state/history';
import { handCapacity } from './build-hand/state/rack';

export type CalculatorMode = 'buildHand' | 'quickTai';

/**
 * Everything the calculator remembers while you use it, and what it works out from that.
 * It lives above the page, so your hand and choices survive a visit to Table settings.
 */
export function useCalculator(settings: DeviceSettings) {
  const [mode, setMode] = useState<CalculatorMode>('buildHand');
  // The built hand and its seat survive switching modes, and Clear resets both (Undo brings both back). The round is remembered with the table settings,
  // except while a Guide example is up, which brings its own
  const [hand, dispatchHand] = useReducer(handReducer, INITIAL_HAND);
  const { seatWind } = hand;
  const setSeatWind = (wind: Wind) => dispatchHand({ type: 'setSeat', wind });
  const [winMethod, setWinMethod] = useState<WinMethod>('discard');
  const [quickTai, setQuickTai] = useState(3);
  const [instantCounts, setInstantCounts] = useState<InstantCounts>(NO_INSTANT_PAYOUTS);
  const [addInstantToTotal, setAddInstantToTotal] = useState(true);
  const [receiptOpen, setReceiptOpen] = useState(false);
  /** The Compass folded away on a phone, once its winds are set */
  const [compassFolded, setCompassFolded] = useState(false);

  // The An Yao counter is offered, and counts, only while the table plays An Yao 2×
  const anYao = settings.houseRules.anYaoDouble;
  const instantKinds = anYao ? INSTANT_KINDS : INSTANT_KINDS.filter((k) => k !== 'bonusPayoutAtStart');
  const instant = anYao ? instantCounts : { ...instantCounts, bonusPayoutAtStart: 0 };
  const quickPayout = calculateQuickPayout({ tai: quickTai, winMethod, instant }, settings);

  const roundWind = hand.exampleRound ?? settings.roundWind;
  const played = playedHand(hand);
  const { winningTile } = played;
  const evaluated = evaluateHand(
    {
      tiles: played.tiles,
      winningTile,
      winMethod,
      seatWind,
      roundWind,
      bonus: hand.bonus,
      declared: played.declared,
      robbedGang: hand.robbedGang,
    },
    settings,
  );
  /** Whether the hand wins, once there is a whole one to judge */
  const handResult = evaluated.status === 'incomplete' ? undefined : evaluated;

  // What the top bar shows: the amount once there is one to pay, and otherwise how far the hand has got
  const paying = mode === 'quickTai' ? quickPayout : handResult?.status === 'win' ? handResult.payout : undefined;
  const pillPayout = {
    amount: paying && formatMoney(totalCollected(paying, addInstantToTotal)),
    tiles: hand.rack.tiles.length,
    capacity: handCapacity(hand.sets),
  };

  // A cleared hand puts the seat back, so the Compass comes out to be set again
  const clearHand = () => {
    dispatchHand({ type: 'clear' });
    setCompassFolded(false);
  };

  /** Fill Build hand from a Guide example, one step Undo can take back. */
  const loadExample = (example: GuideExample) => {
    setMode('buildHand');
    setWinMethod(example.winMethod ?? 'discard');
    dispatchHand({ type: 'load', example });
  };

  /** The table's settings changed: a lowered Max tai brings the chosen Quick tai down, and turning An Yao 2× off drops its count. */
  const applySettings = (next: DeviceSettings) => {
    setQuickTai((t) => clampToMaxTai(t, next));
    if (!next.houseRules.anYaoDouble) setInstantCounts((c) => ({ ...c, bonusPayoutAtStart: 0 }));
  };

  return {
    mode,
    setMode,
    hand,
    dispatchHand,
    clearHand,
    loadExample,
    seatWind,
    setSeatWind,
    /** The round the hand is scored in */
    roundWind,
    winMethod,
    setWinMethod,
    quickTai,
    setQuickTai,
    instantCounts,
    setInstantCounts,
    instantKinds,
    addInstantToTotal,
    setAddInstantToTotal,
    compassFolded,
    setCompassFolded,
    receiptOpen,
    toggleReceipt: () => setReceiptOpen((open) => !open),
    quickPayout,
    handResult,
    /** There is a whole hand to pay for, so the payout card asks how it was won */
    winMethodAsked: mode === 'quickTai' || handResult !== undefined,
    pillPayout,
    applySettings,
  };
}

export type Calculator = ReturnType<typeof useCalculator>;
