// Bonus Tiles: the 8 flowers and 4 animals. What each earns in tai, the instant win for all the flowers,
// and the Instant Payouts (bites) they trigger. Pure, side-effect free; money is in integer cents.

import type { TaiLine } from './hand/scoring';
import type { InstantPayer, InstantPayout } from './settlement';
import { MIN_TAI, stakesAt, type TableSettings } from './tableSettings';
import { WINDS, type Wind, capitalise } from './tiles';

type Numeral = 1 | 2 | 3 | 4;
type Colour = 'red' | 'blue';

export type BonusTileId = `flower-${Colour}-${Numeral}` | 'animal-cat' | 'animal-rat' | 'animal-rooster' | 'animal-centipede';

export interface BonusTileInfo {
  id: BonusTileId;
  kind: 'flower' | 'animal';
  /** What a player calls it, e.g. "Red 2", "Cat" */
  name: string;
  /** A flower's printed number, which decides whose it is: 1 East, 2 South, 3 West, 4 North */
  numeral?: Numeral;
  colour?: Colour;
  /** An animal's Chinese name */
  zh?: string;
}

const NUMERALS: readonly Numeral[] = [1, 2, 3, 4];
const COLOURS: readonly Colour[] = ['red', 'blue'];

/** The 12 bonus tiles in display order: red flowers, blue flowers, then the animals. */
export const BONUS_TILES: readonly BonusTileInfo[] = [
  ...COLOURS.flatMap((colour) =>
    NUMERALS.map((numeral): BonusTileInfo => ({
      id: `flower-${colour}-${numeral}`,
      kind: 'flower',
      name: `${capitalise(colour)} ${numeral}`,
      numeral,
      colour,
    })),
  ),
  { id: 'animal-cat', kind: 'animal', name: 'Cat', zh: '猫' },
  { id: 'animal-rat', kind: 'animal', name: 'Rat', zh: '鼠' },
  { id: 'animal-rooster', kind: 'animal', name: 'Rooster', zh: '鸡' },
  { id: 'animal-centipede', kind: 'animal', name: 'Centipede', zh: '蜈蚣' },
];

const INFO = new Map(BONUS_TILES.map((t) => [t.id, t]));

export function bonusTileInfo(id: BonusTileId): BonusTileInfo {
  const info = INFO.get(id);
  if (!info) throw new Error(`Unknown bonus tile: ${id}`);
  return info;
}

/** The seat a flower number belongs to: 1 East, 2 South, 3 West, 4 North */
export function flowerSeat(numeral: Numeral): Wind {
  return WINDS[numeral - 1] as Wind;
}

/** Whether a bonus tile scores tai for this seat: every animal, and the flowers with the seat's number. */
export function scoresForSeat(id: BonusTileId, seat: Wind): boolean {
  const { kind, numeral } = bonusTileInfo(id);
  return kind === 'animal' || (numeral !== undefined && flowerSeat(numeral) === seat);
}

const flowersOf = (colour: Colour): BonusTileId[] => NUMERALS.map((n) => `flower-${colour}-${n}` as BonusTileId);

/**
 * The tai lines the bonus tiles earn. Your seat's flowers +1 each (the other flowers 0); a one-colour set of
 * four flowers 2 tai net, which includes your own flower of that colour; each animal +1, and +1 more for all four.
 */
export function scoreBonusTiles(tiles: readonly BonusTileId[], seat: Wind): TaiLine[] {
  const held = new Set(tiles);
  const lines: TaiLine[] = [];
  const setColours = COLOURS.filter((colour) => flowersOf(colour).every((id) => held.has(id)));

  for (const id of BONUS_TILES.map((t) => t.id)) {
    const info = bonusTileInfo(id);
    if (!held.has(id) || info.kind !== 'flower' || !scoresForSeat(id, seat) || (info.colour && setColours.includes(info.colour))) continue;
    lines.push({ name: `Your Flower (${info.name})`, tai: 1, ruleId: 'seat-flower' });
  }
  for (const colour of setColours) lines.push({ name: `Four Flowers of One Colour (${capitalise(colour)})`, tai: 2, ruleId: 'flower-set' });

  const animals = BONUS_TILES.filter((t) => t.kind === 'animal' && held.has(t.id));
  for (const { name } of animals) lines.push({ name, tai: 1, ruleId: 'animal' });
  if (animals.length === 4) lines.push({ name: 'All Four Animals', tai: 1, ruleId: 'all-animals' });
  return lines;
}

/** All 8 flowers, or 7 with the 8th robbed, wins at once at the table's Max tai. */
export function isInstantFlowerWin(tiles: readonly BonusTileId[], robbedFlower: boolean): boolean {
  const flowers = new Set(tiles.filter((id) => bonusTileInfo(id).kind === 'flower')).size;
  return flowers === 8 || (flowers === 7 && robbedFlower);
}

/**
 * The Instant Payouts the bonus tiles trigger, priced at 2x (the table's large 1-tai amount) per payer and
 * never capped. A flower pair is paid by everyone when it is your number, or by that seat's player alone.
 * An Yao 2× doubles them all when they were held in the starting tiles and the table plays it.
 */
export function bonusInstantPayouts(
  tiles: readonly BonusTileId[],
  seat: Wind,
  settings: TableSettings,
  heldAtStart: boolean,
): InstantPayout[] {
  const held = new Set(tiles);
  const doubled = heldAtStart && settings.houseRules.anYaoDouble;
  const each = stakesAt(MIN_TAI, settings).s * (doubled ? 2 : 1);
  const fromEveryone: InstantPayer[] = [{ role: 'eachOpponent', players: 3, centsEach: each }];
  const make = (payout: Pick<InstantPayout, 'kind' | 'numeral' | 'colour'>, payers: InstantPayer[]): InstantPayout => ({
    ...payout,
    count: 1,
    totalCents: payers.reduce((sum, p) => sum + p.players * p.centsEach, 0),
    doubled,
    payers,
  });

  const out: InstantPayout[] = [];
  if (held.has('animal-cat') && held.has('animal-rat')) out.push(make({ kind: 'catRat' }, fromEveryone));
  if (held.has('animal-rooster') && held.has('animal-centipede')) out.push(make({ kind: 'roosterCentipede' }, fromEveryone));
  for (const numeral of NUMERALS) {
    if (!held.has(`flower-red-${numeral}`) || !held.has(`flower-blue-${numeral}`)) continue;
    const wind = flowerSeat(numeral);
    out.push(
      make({ kind: 'flowerPair', numeral }, wind === seat ? fromEveryone : [{ role: 'seatPlayer', wind, players: 1, centsEach: each }]),
    );
  }
  for (const colour of COLOURS)
    if (flowersOf(colour).every((id) => held.has(id))) out.push(make({ kind: 'flowerSet', colour }, fromEveryone));
  return out;
}
