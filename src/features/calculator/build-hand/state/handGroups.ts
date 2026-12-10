import { concealedTilesNeeded, readHand, type DeclaredSet, type TileId } from '@/rules';

/**
 * A whole hand's concealed tiles in their sets and pair, as positions in the rack, so it reads like a hand and not
 * just tiles in number order. It goes by the tiles alone, never by which one is the winning tile: a hand can win
 * on one tile and not on another, and regrouping as they were tried made 胡 seem to jump to a different tile.
 * Declared sets have their own place in the tray, so they aren't here. Undefined where there are no groups to
 * show: tiles still to come, or a hand that doesn't split into sets or pairs.
 */
export function handGroups(tiles: readonly TileId[], declared: readonly DeclaredSet[] = []): number[][] | undefined {
  if (tiles.length !== concealedTilesNeeded(declared)) return undefined;
  const reading = readHand([...tiles])[0];
  let wanted: TileId[][];
  if (reading) {
    wanted = [...reading.sets.map((set) => [...set.tiles]), [reading.pair, reading.pair]];
  } else {
    // Seven pairs has no sets to read, but its pairs are plain to see
    const kinds = [...new Set(tiles)];
    if (tiles.length !== 14 || !kinds.every((kind) => tiles.filter((t) => t === kind).length === 2)) return undefined;
    wanted = kinds.map((kind) => [kind, kind]);
  }
  const taken = new Set<number>();
  const groups = wanted.map((group) =>
    group.map((tile) => {
      const at = tiles.findIndex((t, i) => t === tile && !taken.has(i));
      taken.add(at);
      return at;
    }),
  );
  // Only if every tile has found its place
  return taken.size === tiles.length && !taken.has(-1) ? groups : undefined;
}
