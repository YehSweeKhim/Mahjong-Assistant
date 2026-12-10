// How the loose tiles are grouped on screen. A whole hand reads itself into sets (handGroups). Once a tile is
// taken out, those groups are remembered with an empty place where it was, so nothing else has to move: reading
// the hand afresh shuffled groups made of the same tiles into each other.

import type { DeclaredSet, TileId } from '@/rules';
import { handGroups } from './handGroups';
import type { Rack } from './rack';

/** A group as remembered: its tiles in order, null where one has been taken out */
export type Arranged = (TileId | null)[][];
/** A group as shown: positions in the rack, null for an empty place */
export type Groups = (number | null)[][];

/** The groups remembered, as positions in the rack. Tiles of one kind are shared out in order. */
function positions(arranged: Arranged, tiles: readonly TileId[]): Groups {
  const taken = new Set<number>();
  return arranged.map((group) =>
    group.map((tile) => {
      if (tile === null) return null;
      const at = tiles.findIndex((t, i) => t === tile && !taken.has(i));
      taken.add(at);
      return at;
    }),
  );
}

/** The groups to show; undefined where the tiles are just a row */
export function shownGroups(hand: { rack: Rack; sets: DeclaredSet[]; arranged?: Arranged }): Groups | undefined {
  return hand.arranged ? positions(hand.arranged, hand.rack.tiles) : handGroups(hand.rack.tiles, hand.sets);
}

/** Those groups as the tiles in them, leaving the place of the tile at `without` empty */
export function groupTiles(groups: Groups, tiles: readonly TileId[], without?: number): Arranged {
  return groups.map((group) => group.map((i) => (i === null || i === without ? null : tiles[i]!)));
}

/** A new tile takes the first empty place, or joins the end */
export function placeTile(arranged: Arranged, tile: TileId): Arranged {
  const g = arranged.findIndex((group) => group.includes(null));
  if (g < 0) return [...arranged, [tile]];
  const at = arranged[g]!.indexOf(null);
  return arranged.map((group, i) => (i === g ? group.map((t, j) => (j === at ? tile : t)) : group));
}
