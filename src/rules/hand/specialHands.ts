// The hands that are not four sets and a pair: Seven Pairs and Thirteen Wonders, and the hand won the
// moment the fourth wind is declared (Four Great Blessings).

import { tileInfo, WINDS, type TileId } from '@/rules/tiles';
import type { DeclaredSet } from './declaredSets';
import { colourLine, winContextLines, type ScoringContext, type TaiLine } from './scoring';

/** 1 and 9 of each suit, the four winds and the three dragons */
const THIRTEEN: readonly TileId[] = [
  'char-1',
  'char-9',
  'circle-1',
  'circle-9',
  'bamboo-1',
  'bamboo-9',
  'wind-east',
  'wind-south',
  'wind-west',
  'wind-north',
  'dragon-red',
  'dragon-green',
  'dragon-white',
];

const counts = (tiles: TileId[]) => tiles.reduce((map, t) => map.set(t, (map.get(t) ?? 0) + 1), new Map<TileId, number>());

/** Seven different pairs. Four of a tile is not two pairs. */
export function isSevenPairs(tiles: TileId[]): boolean {
  if (tiles.length !== 14) return false;
  const held = counts(tiles);
  return held.size === 7 && [...held.values()].every((n) => n === 2);
}

/** All 13 of the 1s, 9s, winds and dragons, one of them doubled. */
export function isThirteenWonders(tiles: TileId[]): boolean {
  if (tiles.length !== 14) return false;
  const held = counts(tiles);
  return held.size === 13 && THIRTEEN.every((id) => held.has(id));
}

/** A pong or gang of every wind is declared: the hand is won as soon as the fourth is. */
export function allFourWindsDeclared(declared: readonly DeclaredSet[]): boolean {
  const winds = new Set(declared.filter((s) => s.kind !== 'chi').map((s) => s.tile));
  return WINDS.every((wind) => winds.has(`wind-${wind}`));
}

/** Seven Pairs: 2 tai, plus a one-suit colour and the way of winning. All honours is worth the Max tai instead. */
export function scoreSevenPairs(tiles: TileId[], context: ScoringContext): TaiLine[] {
  if (tiles.every((t) => tileInfo(t).suit === 'honour'))
    return [{ name: 'All Honours', tai: context.maxTai, ruleId: 'all-honours', limit: true }];
  const colour = colourLine(tiles);
  // Seven pairs is fully concealed, so nothing has been exposed
  return [{ name: 'Seven Pairs', tai: 2, ruleId: 'seven-pairs' }, ...(colour ? [colour] : []), ...winContextLines(context, false)];
}

export const THIRTEEN_WONDERS_LINE: TaiLine = { name: 'Thirteen Wonders', tai: 13, ruleId: 'thirteen-wonders', limit: true };
export const FOUR_GREAT_BLESSINGS_LINE: TaiLine = { name: 'Four Great Blessings', tai: 5, ruleId: 'four-great-blessings', limit: true };
