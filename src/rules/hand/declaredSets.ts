// Declared sets: the Chi, Pong, Gang and Concealed Gang a player records during the hand. Locked in
// when the hand is read, so only the rest of the tiles are split into sets.

import { tileInfo, type TileId } from '@/rules/tiles';
import type { Meld } from './readings';

export type DeclaredSetKind = 'chi' | 'pong' | 'gang' | 'concealedGang';

export interface DeclaredSet {
  kind: DeclaredSetKind;
  /** The tile of a pong or gang; for a chi, its lowest tile (a 3-4-5 is `3`) */
  tile: TileId;
}

/** The tiles of one set: a chi's three in a row, a pong's three alike, a gang's four alike. */
export function declaredSetTiles({ kind, tile }: DeclaredSet): TileId[] {
  if (kind === 'chi') {
    const { suit, rank } = tileInfo(tile);
    return [0, 1, 2].map((step) => `${suit}-${rank + step}` as TileId);
  }
  return Array.from({ length: kind === 'pong' ? 3 : 4 }, () => tile);
}

/**
 * The first tile of the run a Chi tapped on `tile` makes. An 8 or a 9 makes 7-8-9, so the run always fits;
 * winds and dragons make no runs.
 */
export function chiStart(tile: TileId): TileId | undefined {
  const { suit, rank } = tileInfo(tile);
  if (suit === 'honour') return undefined;
  return `${suit}-${Math.min(rank, 7)}` as TileId;
}

/** How a declared set joins the reading. A gang scores as its pong, and adds no tai of its own. */
export function declaredMeld(set: DeclaredSet): Meld {
  const [a, b, c] = declaredSetTiles(set) as [TileId, TileId, TileId];
  return { kind: set.kind === 'chi' ? 'chi' : 'pong', tiles: [a, b, c], declared: set.kind };
}

/** The tiles left to hold concealed. A gang is four tiles, but a hand is 14 plus one per gang, so every declared set, a gang included, takes 3 off the 14. */
export function concealedTilesNeeded(sets: readonly DeclaredSet[]): number {
  return 14 - 3 * sets.length;
}
