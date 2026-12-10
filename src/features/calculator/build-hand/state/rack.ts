// The hand rack for Tap-to-Build Hand: which tiles the player has tapped in, kept sorted, with one
// marked as the winning tile. Pure functions; the app keeps the history for Undo.

import { concealedTilesNeeded, declaredSetTiles, TILE_ORDER, type DeclaredSet, type TileId } from '@/rules';

export const MAX_COPIES = 4;

export interface Rack {
  /** Sorted in rack order */
  tiles: TileId[];
  /** Index of the winning tile in `tiles`, or -1 when the rack is empty */
  winIndex: number;
}

export const EMPTY_RACK: Rack = { tiles: [], winIndex: -1 };

/** How many tiles the concealed rack holds: 14, less 3 for each declared set. */
export const handCapacity = (sets: readonly DeclaredSet[] = []) => concealedTilesNeeded(sets);

/** Copies of a tile in play: in the rack, and in the sets declared (a pong is 3, a gang 4, a chi 1 of each of its tiles). */
export function copiesUsed(rack: Rack, id: TileId, sets: readonly DeclaredSet[] = []): number {
  return rack.tiles.filter((t) => t === id).length + sets.flatMap(declaredSetTiles).filter((t) => t === id).length;
}

export function canAdd(rack: Rack, id: TileId, sets: readonly DeclaredSet[] = []): boolean {
  return rack.tiles.length < handCapacity(sets) && copiesUsed(rack, id, sets) < MAX_COPIES;
}

/** Add a tile in its sorted place; it becomes the winning tile. Returns the same rack when it can't be added. */
export function addTile(rack: Rack, id: TileId, sets: readonly DeclaredSet[] = []): Rack {
  if (!canAdd(rack, id, sets)) return rack;
  const order = TILE_ORDER.get(id) ?? 0;
  // After any copies already there, so the new tile sits at the end of its group
  const at = rack.tiles.findIndex((t) => (TILE_ORDER.get(t) ?? 0) > order);
  const index = at === -1 ? rack.tiles.length : at;
  return { tiles: [...rack.tiles.slice(0, index), id, ...rack.tiles.slice(index)], winIndex: index };
}

/**
 * Whether a set can be declared: at most four, every one of its tiles still has a free copy, and the tiles
 * already in the rack still fit once the set takes 3 off the concealed count.
 */
export function canDeclare(rack: Rack, set: DeclaredSet, sets: readonly DeclaredSet[]): boolean {
  // A set needs room for three tiles, which also stops a 5th set: four leave room for just the pair
  if (rack.tiles.length > handCapacity(sets) - 3) return false;
  const needed = declaredSetTiles(set);
  return needed.every((id) => copiesUsed(rack, id, sets) + needed.filter((t) => t === id).length <= MAX_COPIES);
}

export function setWinningTile(rack: Rack, index: number): Rack {
  // Tapping the winning tile again changes nothing, so it must not cost an Undo
  if (index < 0 || index >= rack.tiles.length || index === rack.winIndex) return rack;
  return { ...rack, winIndex: index };
}

/** Remove one tile; the winning tile stays put, or moves to the last tile if it was the one removed. */
export function removeTileAt(rack: Rack, index: number): Rack {
  if (index < 0 || index >= rack.tiles.length) return rack;
  const tiles = rack.tiles.filter((_, i) => i !== index);
  const winIndex = index === rack.winIndex ? tiles.length - 1 : rack.winIndex > index ? rack.winIndex - 1 : rack.winIndex;
  return { tiles, winIndex };
}
