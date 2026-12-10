import { concealedTilesNeeded, declaredSetTiles, type DeclaredSet, type TileId, SUIT_NAMES } from '@/rules';

const SUITS = [
  { prefix: 'char-', name: SUIT_NAMES.char },
  { prefix: 'circle-', name: SUIT_NAMES.circle },
  { prefix: 'bamboo-', name: `${SUIT_NAMES.bamboo}s` },
];

/**
 * A bigger hand the tiles so far are close to, in a line, so it isn't thrown away by accident. Nothing once the
 * hand is whole, since the payout card then says what it is.
 */
export function handAdvice(tiles: readonly TileId[], sets: readonly DeclaredSet[], playsSevenPairs: boolean): string | undefined {
  if (tiles.length >= concealedTilesNeeded(sets)) return undefined;
  const pairs = new Set(tiles.filter((tile) => tiles.indexOf(tile) !== tiles.lastIndexOf(tile))).size;
  if (playsSevenPairs && sets.length === 0 && pairs >= 5)
    return `You have ${pairs} pairs. Seven different pairs wins with Seven Pairs: 2 tai`;

  const all = [...tiles, ...sets.flatMap(declaredSetTiles)];
  if (all.length < 8) return undefined;
  const bySuit = SUITS.map(({ prefix, name }) => ({ name, count: all.filter((tile) => tile.startsWith(prefix)).length }));
  const most = bySuit.reduce((a, b) => (b.count > a.count ? b : a));
  const suited = bySuit.reduce((sum, suit) => sum + suit.count, 0);
  // Mostly one suit: at most two tiles of the others to get rid of
  if (most.count < 6 || suited - most.count > 2) return undefined;
  return most.count === all.length
    ? `All ${most.name} so far. Stick to them for Full Colour: 4 tai`
    : `Mostly ${most.name}? One suit with winds or dragons is Half Colour: 2 tai`;
}
