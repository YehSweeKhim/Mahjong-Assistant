// Evaluating a built hand: score its best reading and settle it, or say why it isn't a win.

import { concealedTilesNeeded, declaredMeld, type DeclaredSet } from './declaredSets';
import { bonusInstantPayouts, isInstantFlowerWin, scoreBonusTiles, type BonusTileId } from '@/rules/bonus';
import { calculateQuickPayout, type HandPayout, type WinMethod } from '@/rules/settlement';
import { DEFAULT_TABLE_SETTINGS, type TableSettings } from '@/rules/tableSettings';
import type { TileId, Wind } from '@/rules/tiles';
import { readHand, type Reading } from './readings';
import { pingHuVerdict, scoreReading, totalTai, type Note, type ScoringContext, type TaiLine } from './scoring';
import {
  allFourWindsDeclared,
  FOUR_GREAT_BLESSINGS_LINE,
  isSevenPairs,
  isThirteenWonders,
  scoreSevenPairs,
  THIRTEEN_WONDERS_LINE,
} from './specialHands';
import { MIN_TAI } from '@/rules/tableSettings';

/** The Bonus Tiles a player holds beside the hand */
export interface BonusHand {
  tiles: readonly BonusTileId[];
  /** They were held in the starting tiles, before replacing flowers: An Yao 2× doubles their Instant Payouts */
  heldAtStart?: boolean;
  /** The 8th flower was robbed: 7 flowers and that one win at once */
  robbedFlower?: boolean;
}

export interface BuiltHand {
  tiles: TileId[];
  /** Missing only for an instant flower win, which needs no hand */
  winningTile?: TileId;
  winMethod: WinMethod;
  /** The player's seat, set on the Compass */
  seatWind: Wind;
  /** The prevailing wind of the round, set on the Compass's centre coin */
  roundWind: Wind;
  /** Flowers and animals held beside the hand */
  bonus?: BonusHand;
  /** Sets declared during the hand, locked in; `tiles` are the concealed rest */
  declared?: readonly DeclaredSet[];
  /** The winning tile was a gang being added to a pong, which another player robbed (a discard win) */
  robbedGang?: boolean;
}

export type HandResult =
  /** Tiles are still to come, or the winning one isn't picked: there is nothing to score yet */
  | { status: 'incomplete' }
  | {
      status: 'win';
      /** The reading that scored best; null for a hand that has none: an instant win, Seven Pairs or Thirteen Wonders */
      reading: Reading | null;
      /** The tai paid: capped at the table's Max tai */
      tai: number;
      /** What the hand is worth before the cap */
      uncappedTai: number;
      taiLines: TaiLine[];
      payout: HandPayout;
      /** One-line notes on how the hand scored, e.g. why it is not ping hu. Never blocking */
      notes?: Note[];
    }
  | { status: 'notAWin'; reason: 'noSets' | 'noTai'; message: string; notes?: Note[] };

/** The fewest tai a hand needs to win */
const MIN_WINNING_TAI = 1;

/** The hand's payout with the Bonus Tiles' Instant Payouts settled beside it. */
function settle(hand: BuiltHand, tai: number, settings: TableSettings): HandPayout {
  const base = calculateQuickPayout({ tai, winMethod: hand.winMethod }, settings);
  return { ...base, ...handInstantPayouts(hand, settings) };
}

/**
 * The Instant Payouts a hand has earned so far: its declared gangs and its flowers and animals. They are paid
 * the moment they happen, so this needs no complete hand, let alone a winning one.
 */
export function handInstantPayouts(
  hand: Pick<BuiltHand, 'declared' | 'bonus' | 'seatWind'>,
  settings: TableSettings,
): Pick<HandPayout, 'instantPayouts' | 'instantTotalCents'> {
  // Gangs pay their Instant Payouts like Quick tai's counted ones
  const declared = hand.declared ?? [];
  const instant = {
    exposedGang: declared.filter((s) => s.kind === 'gang').length,
    concealedGang: declared.filter((s) => s.kind === 'concealedGang').length,
  };
  const gangs = calculateQuickPayout({ tai: MIN_TAI, winMethod: 'discard', instant }, settings).instantPayouts;
  const bonus = bonusInstantPayouts(hand.bonus?.tiles ?? [], hand.seatWind, settings, hand.bonus?.heldAtStart ?? false);
  const instantPayouts = [...gangs, ...bonus];
  return { instantPayouts, instantTotalCents: instantPayouts.reduce((sum, p) => sum + p.totalCents, 0) };
}

const SET_WORDS = ['no sets', 'one set', 'two sets', 'three sets', 'four sets'];

/** Why the tiles aren't four sets and a pair; a hand with four of one tile probably has a gang tapped in as tiles. */
function notAWinBySets(tiles: TileId[], declaredCount: number, sevenPairsOff: boolean): HandResult {
  if (sevenPairsOff) {
    const message = "You have seven pairs, but your table doesn't count them.";
    return {
      status: 'notAWin',
      reason: 'noSets',
      message,
      notes: [{ text: 'Seven pairs is switched off at this table. Turn it on in Table settings to score it.', ruleId: 'seven-pairs' }],
    };
  }
  const fourOfOne = tiles.some((id) => tiles.filter((t) => t === id).length === 4);
  const message = fourOfOne
    ? 'You have four of the same tile. Add them with the Gang or Concealed Gang button instead, so they count as one set.'
    : `These ${tiles.length} tiles don't make ${SET_WORDS[4 - declaredCount] ?? 'sets'} and a pair. Did you tap a wrong tile?`;
  return { status: 'notAWin', reason: 'noSets', message };
}

/**
 * Score a hand by its highest-tai reading and settle it, or say why it isn't a win. Takes a hand at any stage:
 * one with nothing to score yet is incomplete.
 */
export function evaluateHand(hand: BuiltHand, settings: TableSettings = DEFAULT_TABLE_SETTINGS): HandResult {
  const bonusTiles = hand.bonus?.tiles ?? [];
  if (isInstantFlowerWin(bonusTiles, hand.bonus?.robbedFlower ?? false)) {
    // 8 flowers, or 7 and a robbed one, win at the Max tai whatever else is in the hand
    const eight = new Set(bonusTiles.filter((id) => id.startsWith('flower'))).size === 8;
    const line = eight
      ? { name: 'Eight Flowers (八花)', tai: settings.maxTai, ruleId: 'eight-flowers' }
      : { name: 'Seven Flowers and a Robbed Flower (抢花)', tai: settings.maxTai, ruleId: 'robbed-flower' };
    return {
      status: 'win',
      reading: null,
      tai: settings.maxTai,
      uncappedTai: settings.maxTai,
      taiLines: [line],
      payout: settle(hand, settings.maxTai, settings),
    };
  }
  const declared = hand.declared ?? [];
  const needed = concealedTilesNeeded(declared);
  // The fourth wind wins with no other tiles; any other hand needs them all, and the one that won it
  if (!allFourWindsDeclared(declared) && (hand.tiles.length < needed || !hand.winningTile)) return { status: 'incomplete' };
  const context: ScoringContext = {
    winMethod: hand.winMethod,
    winningTile: hand.winningTile,
    seatWind: hand.seatWind,
    roundWind: hand.roundWind,
    bonusTileCount: bonusTiles.length,
    windPairPingHu: settings.houseRules.windPairPingHu,
    maxTai: settings.maxTai,
    menQing: settings.houseRules.menQing,
    robbedGang: hand.robbedGang ?? false,
  };
  // The fourth wind declared wins the hand at once, whatever else is in the rack
  if (allFourWindsDeclared(declared)) {
    // but the pair, once it is in, can make it a hand that pays the table limit: All Honours, or Eighteen Arhats
    const readings = hand.tiles.length === needed ? readHand(hand.tiles) : [];
    const limit = readings
      .map((whole) => scoreReading({ ...whole, sets: [...declared.map(declaredMeld), ...whole.sets] }, context)[0])
      .find((line) => line?.limit);
    const line = limit ?? FOUR_GREAT_BLESSINGS_LINE;
    const tai = Math.min(line.tai, settings.maxTai);
    return {
      status: 'win',
      reading: null,
      tai,
      uncappedTai: line.tai,
      taiLines: [line],
      payout: settle(hand, tai, settings),
    };
  }
  const bonusLines = scoreBonusTiles(bonusTiles, hand.seatWind);
  /** A big hand is worth the whole hand, so the bonus tiles add nothing to it */
  const withBonus = (lines: TaiLine[]) => (lines[0]?.limit ? lines : [...lines, ...bonusLines]);

  // Everything the concealed tiles could be: sets and a pair (declared sets locked in), and the two hands that are not
  const fits = hand.tiles.length === needed;
  const candidates: { reading: Reading | null; taiLines: TaiLine[] }[] = (fits ? readHand(hand.tiles) : []).map((whole) => {
    const reading = { ...whole, sets: [...declared.map(declaredMeld), ...whole.sets] };
    return { reading, taiLines: withBonus(scoreReading(reading, context)) };
  });
  let sevenPairsOff = false;
  // Both need all 14 tiles concealed, which they check themselves, so a declared set rules them out
  if (fits) {
    if (isSevenPairs(hand.tiles)) {
      if (settings.houseRules.sevenPairs) candidates.push({ reading: null, taiLines: withBonus(scoreSevenPairs(hand.tiles, context)) });
      else sevenPairsOff = true;
    }
    if (isThirteenWonders(hand.tiles)) candidates.push({ reading: null, taiLines: [THIRTEEN_WONDERS_LINE] });
  }
  if (candidates.length === 0) return notAWinBySets(hand.tiles, declared.length, sevenPairsOff);
  const best = candidates.reduce((a, b) => (totalTai(b.taiLines) > totalTai(a.taiLines) ? b : a));
  const uncappedTai = totalTai(best.taiLines);
  const notes = best.reading ? pingHuVerdict(best.reading, context).notes : [];
  if (uncappedTai < MIN_WINNING_TAI) {
    return {
      status: 'notAWin',
      reason: 'noTai',
      message: 'This hand scores 0 tai (a chicken hand, 鸡胡). Your table needs at least 1 tai to win.',
      ...(notes.length > 0 && { notes }),
    };
  }
  const tai = Math.min(uncappedTai, settings.maxTai);
  return {
    status: 'win',
    reading: best.reading,
    tai,
    uncappedTai,
    taiLines: best.taiLines,
    payout: settle(hand, tai, settings),
    ...(notes.length > 0 && { notes }),
  };
}
