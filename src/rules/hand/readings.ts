// Reading a hand: every way to split its concealed tiles into sets and a pair.

import { STANDARD_TILES, TILE_ORDER, tileInfo, type TileId } from '@/rules/tiles';

export interface Meld {
  kind: 'chi' | 'pong';
  tiles: [TileId, TileId, TileId];
  /** Declared during the hand and locked in, so the winning tile cannot have completed it. Which kind it was
      decides what it does to Men Qing (a concealed gang takes no discard) and Hidden Treasure. */
  declared?: 'chi' | 'pong' | 'gang' | 'concealedGang';
}

/** One way to read the hand: its sets and a pair (all four sets, or the rest once some are declared) */
export interface Reading {
  sets: Meld[];
  pair: TileId;
}

type Counts = Map<TileId, number>;

function countTiles(tiles: TileId[]): Counts {
  const counts: Counts = new Map();
  for (const t of tiles) counts.set(t, (counts.get(t) ?? 0) + 1);
  return counts;
}

/** The suited tile `step` ranks above `id`, if there is one. */
function above(id: TileId, step: number): TileId | undefined {
  const { suit, rank } = tileInfo(id);
  if (suit === 'honour' || rank + step > 9) return undefined;
  return `${suit}-${rank + step}` as TileId;
}

/** Every way to split the counted tiles into sets, always taking the lowest tile left first. */
function splitIntoSets(counts: Counts): Meld[][] {
  const lowest = STANDARD_TILES.find((t) => (counts.get(t.id) ?? 0) > 0)?.id;
  if (!lowest) return [[]];
  const take = (ids: TileId[]) => {
    const next = new Map(counts);
    for (const id of ids) next.set(id, (next.get(id) ?? 0) - 1);
    return next;
  };
  const results: Meld[][] = [];
  if ((counts.get(lowest) ?? 0) >= 3) {
    const pong: Meld = { kind: 'pong', tiles: [lowest, lowest, lowest] };
    for (const rest of splitIntoSets(take([lowest, lowest, lowest]))) results.push([pong, ...rest]);
  }
  const second = above(lowest, 1);
  const third = above(lowest, 2);
  if (second && third && (counts.get(second) ?? 0) > 0 && (counts.get(third) ?? 0) > 0) {
    const chi: Meld = { kind: 'chi', tiles: [lowest, second, third] };
    for (const rest of splitIntoSets(take([lowest, second, third]))) results.push([chi, ...rest]);
  }
  return results;
}

/**
 * Every reading of the concealed tiles as sets and a pair (none if they don't make one). That is 14 tiles
 * for four sets, or 11, 8, 5 or 2 once sets are declared; any other count has no reading.
 */
export function readHand(tiles: TileId[]): Reading[] {
  if (tiles.length < 2 || tiles.length > 14 || (tiles.length - 2) % 3 !== 0) return [];
  const counts = countTiles(tiles);
  const pairs = [...counts.keys()]
    .filter((id) => (counts.get(id) ?? 0) >= 2)
    .sort((a, b) => (TILE_ORDER.get(a) ?? 0) - (TILE_ORDER.get(b) ?? 0));
  return pairs.flatMap((pair) => {
    const rest = new Map(counts);
    rest.set(pair, (rest.get(pair) ?? 0) - 2);
    return splitIntoSets(rest).map((sets) => ({ sets, pair }));
  });
}
