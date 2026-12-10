// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  BONUS_TILES,
  bonusInstantPayouts,
  DEFAULT_HOUSE_RULES,
  DEFAULT_TABLE_SETTINGS,
  isInstantFlowerWin,
  scoresForSeat,
  type BonusTileId,
  type TableSettings,
} from '@/rules';
import { scoreBonusTiles } from '@/rules/bonus';

const RED: BonusTileId[] = ['flower-red-1', 'flower-red-2', 'flower-red-3', 'flower-red-4'];
const BLUE: BonusTileId[] = ['flower-blue-1', 'flower-blue-2', 'flower-blue-3', 'flower-blue-4'];
const ANIMALS: BonusTileId[] = ['animal-cat', 'animal-rat', 'animal-rooster', 'animal-centipede'];

const taiOf = (tiles: BonusTileId[], seat: Parameters<typeof scoreBonusTiles>[1]) =>
  scoreBonusTiles(tiles, seat).reduce((sum, l) => sum + l.tai, 0);
const withRules = (houseRules: Partial<TableSettings['houseRules']>): TableSettings => ({
  ...DEFAULT_TABLE_SETTINGS,
  houseRules: { ...DEFAULT_HOUSE_RULES, ...houseRules },
});

describe('the bonus tiles', () => {
  it('are 8 flowers and 4 animals, each named after its art file', () => {
    expect(BONUS_TILES).toHaveLength(12);
    expect(BONUS_TILES.filter((t) => t.kind === 'flower')).toHaveLength(8);
    expect(BONUS_TILES.map((t) => t.id)).toEqual([...RED, ...BLUE, ...ANIMALS]);
  });

  it("score for a seat when they are an animal, or the flower with that seat's number (1 East, 2 South, 3 West, 4 North)", () => {
    expect(scoresForSeat('flower-red-2', 'south')).toBe(true);
    expect(scoresForSeat('flower-blue-2', 'south')).toBe(true);
    expect(scoresForSeat('flower-red-2', 'east')).toBe(false);
    expect(scoresForSeat('flower-blue-4', 'north')).toBe(true);
    expect(scoresForSeat('animal-rat', 'west')).toBe(true);
  });
});

describe('scoreBonusTiles', () => {
  it("scores +1 tai for each flower with your seat's number, and 0 for the others", () => {
    expect(scoreBonusTiles(['flower-red-2'], 'south')).toEqual([{ name: 'Your Flower (Red 2)', tai: 1, ruleId: 'seat-flower' }]);
    expect(scoreBonusTiles(['flower-red-3'], 'south')).toEqual([]);
    expect(taiOf(['flower-red-2', 'flower-blue-2'], 'south')).toBe(2);
    expect(taiOf(['flower-red-1', 'flower-red-3', 'flower-blue-4'], 'south')).toBe(0);
  });

  it('scores +1 tai for each animal, whatever the seat', () => {
    expect(scoreBonusTiles(['animal-cat'], 'north')).toEqual([{ name: 'Cat', tai: 1, ruleId: 'animal' }]);
    expect(taiOf(['animal-cat', 'animal-rooster'], 'east')).toBe(2);
  });

  it('adds +1 more for all four animals (5 tai in all)', () => {
    expect(taiOf(ANIMALS, 'west')).toBe(5);
    expect(scoreBonusTiles(ANIMALS, 'west').at(-1)).toEqual({ name: 'All Four Animals', tai: 1, ruleId: 'all-animals' });
  });

  it('counts a one-colour set of four flowers as 2 tai net, your own flower included', () => {
    expect(scoreBonusTiles(RED, 'east')).toEqual([{ name: 'Four Flowers of One Colour (Red)', tai: 2, ruleId: 'flower-set' }]);
    expect(taiOf(BLUE, 'south')).toBe(2);
  });

  it('counts a set once and a second matching flower of your number on top', () => {
    // red set 2, plus your own blue 1 flower
    expect(taiOf([...RED, 'flower-blue-1'], 'east')).toBe(3);
    // both sets: 2 + 2, with your own flowers inside them
    expect(taiOf([...RED, ...BLUE], 'east')).toBe(4);
  });

  it('adds flowers and animals together', () => {
    expect(taiOf(['flower-red-3', 'flower-blue-3', 'animal-rat', 'animal-cat'], 'west')).toBe(4);
  });
});

describe('isInstantFlowerWin', () => {
  it('is true for all 8 flowers', () => {
    expect(isInstantFlowerWin([...RED, ...BLUE], false)).toBe(true);
  });

  it('is true for 7 flowers when the 8th was robbed, and not otherwise', () => {
    expect(isInstantFlowerWin([...RED, ...BLUE.slice(0, 3)], true)).toBe(true);
    expect(isInstantFlowerWin([...RED, ...BLUE.slice(0, 3)], false)).toBe(false);
  });

  it('is false for fewer flowers, even with a robbed flower, and animals do not count', () => {
    expect(isInstantFlowerWin([...RED, 'flower-blue-1', 'flower-blue-2'], true)).toBe(false);
    expect(isInstantFlowerWin([...RED, ...ANIMALS], true)).toBe(false);
  });
});

describe('bonusInstantPayouts at the default 50¢ / $1 stakes (2x is $1.00)', () => {
  const payouts = (
    tiles: BonusTileId[],
    seat: Parameters<typeof scoreBonusTiles>[1] = 'south',
    settings = DEFAULT_TABLE_SETTINGS,
    heldAtStart = false,
  ) => bonusInstantPayouts(tiles, seat, settings, heldAtStart);

  it('pays nothing for a lone animal or a lone flower', () => {
    expect(payouts(['animal-cat', 'flower-red-2', 'flower-blue-3'])).toEqual([]);
  });

  it.each([
    ['Cat + Rat', ['animal-cat', 'animal-rat'] as BonusTileId[], 'catRat'],
    ['Rooster + Centipede', ['animal-rooster', 'animal-centipede'] as BonusTileId[], 'roosterCentipede'],
  ])('%s: 2x from each of the three opponents', (_, tiles, kind) => {
    expect(payouts(tiles)).toEqual([
      { kind, count: 1, totalCents: 300, doubled: false, payers: [{ role: 'eachOpponent', players: 3, centsEach: 100 }] },
    ]);
  });

  it('pays all four animals as two pairs', () => {
    expect(payouts(ANIMALS).map((p) => p.kind)).toEqual(['catRat', 'roosterCentipede']);
  });

  it('two flowers of your own number: 2x from everyone', () => {
    expect(payouts(['flower-red-2', 'flower-blue-2'], 'south')).toEqual([
      {
        kind: 'flowerPair',
        numeral: 2,
        count: 1,
        totalCents: 300,
        doubled: false,
        payers: [{ role: 'eachOpponent', players: 3, centsEach: 100 }],
      },
    ]);
  });

  it("two flowers of another seat's number: 2x from that seat's player alone", () => {
    expect(payouts(['flower-red-3', 'flower-blue-3'], 'south')).toEqual([
      {
        kind: 'flowerPair',
        numeral: 3,
        count: 1,
        totalCents: 100,
        doubled: false,
        payers: [{ role: 'seatPlayer', wind: 'west', players: 1, centsEach: 100 }],
      },
    ]);
  });

  it('a one-colour set of four flowers: 2x from everyone', () => {
    expect(payouts(RED).find((p) => p.kind === 'flowerSet')).toEqual({
      kind: 'flowerSet',
      colour: 'red',
      count: 1,
      totalCents: 300,
      doubled: false,
      payers: [{ role: 'eachOpponent', players: 3, centsEach: 100 }],
    });
  });

  it('a set and the pairs inside it are separate payouts', () => {
    // red set plus blue 1 as East: the set, and the pair of 1s from everyone
    expect(payouts([...RED, 'flower-blue-1'], 'east').map((p) => [p.kind, p.totalCents])).toEqual([
      ['flowerPair', 300],
      ['flowerSet', 300],
    ]);
  });

  it('lists payouts in a steady order: animal pairs, flower pairs by number, then flower sets', () => {
    const kinds = payouts([...ANIMALS, ...RED, ...BLUE], 'south').map((p) => p.kind);
    expect(kinds).toEqual(['catRat', 'roosterCentipede', 'flowerPair', 'flowerPair', 'flowerPair', 'flowerPair', 'flowerSet', 'flowerSet']);
  });

  it("prices from the table's 1-tai amounts, not the tai limit", () => {
    const dollarTwo: TableSettings = { ...DEFAULT_TABLE_SETTINGS, stakesId: 'p1.00' };
    expect(payouts(['animal-cat', 'animal-rat'], 'south', dollarTwo)[0]?.payers[0]?.centsEach).toBe(200);
  });

  describe('An Yao 2×', () => {
    it('doubles every bonus payout when they were held in the starting tiles and the table plays An Yao', () => {
      const [pair] = payouts(['animal-cat', 'animal-rat'], 'south', withRules({ anYaoDouble: true }), true);
      expect(pair).toMatchObject({ doubled: true, totalCents: 600, payers: [{ centsEach: 200 }] });
    });

    it('doubles the single-payer flower pair too', () => {
      const [pair] = payouts(['flower-red-3', 'flower-blue-3'], 'south', withRules({ anYaoDouble: true }), true);
      expect(pair).toMatchObject({ doubled: true, totalCents: 200 });
    });

    it('does not double when the hand was not held at the start', () => {
      expect(payouts(['animal-cat', 'animal-rat'], 'south', withRules({ anYaoDouble: true }), false)[0]).toMatchObject({
        doubled: false,
        totalCents: 300,
      });
    });

    it('does not double when the table does not play An Yao', () => {
      expect(payouts(['animal-cat', 'animal-rat'], 'south', withRules({ anYaoDouble: false }), true)[0]).toMatchObject({
        doubled: false,
        totalCents: 300,
      });
    });
  });
});
