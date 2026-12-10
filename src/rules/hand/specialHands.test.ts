// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TABLE_SETTINGS,
  evaluateHand,
  type BonusTileId,
  type DeclaredSet,
  type HouseRules,
  type MaxTai,
  type TableSettings,
  type TileId,
  type Wind,
  type WinMethod,
} from '@/rules';
import { tiles } from '@/test/hands';

interface Options {
  winMethod?: WinMethod;
  seatWind?: Wind;
  roundWind?: Wind;
  bonus?: BonusTileId[];
  declared?: DeclaredSet[];
  robbedGang?: boolean;
  maxTai?: MaxTai;
  houseRules?: Partial<HouseRules>;
}

/** Evaluate a hand written as a tile code; the last tile in the code won it. Seat West, round East. */
function evaluate(
  code: string,
  {
    winMethod = 'discard',
    seatWind = 'west',
    roundWind = 'east',
    bonus = [],
    declared = [],
    robbedGang = false,
    maxTai = 5,
    houseRules = {},
  }: Options = {},
) {
  const t = tiles(code);
  const settings: TableSettings = {
    ...DEFAULT_TABLE_SETTINGS,
    maxTai,
    // These tests are about hands, so the table plays Seven Pairs unless one says otherwise
    houseRules: { ...DEFAULT_TABLE_SETTINGS.houseRules, sevenPairs: true, ...houseRules },
  };
  return evaluateHand(
    { tiles: t, winningTile: t.at(-1) as TileId, winMethod, seatWind, roundWind, bonus: { tiles: bonus }, declared, robbedGang },
    settings,
  );
}

const lines = (result: ReturnType<typeof evaluate>) => (result.status === 'win' ? result.taiLines.map((l) => `${l.name} ${l.tai}`) : []);
const tai = (result: ReturnType<typeof evaluate>) => (result.status === 'win' ? [result.uncappedTai, result.tai] : []);

describe('Seven Pairs', () => {
  const SEVEN = '11m 33m 55p 77p 99s 22s EE';

  it('scores 2 tai, fully concealed', () => {
    const result = evaluate(SEVEN);

    expect(lines(result)).toEqual(['Seven Pairs 2']);
    expect(result.status === 'win' && result.reading).toBeNull();
  });

  it('adds Zi Mo and Men Qing on a self-draw', () => {
    expect(lines(evaluate(SEVEN, { winMethod: 'selfDraw' }))).toEqual(['Seven Pairs 2', 'Zi Mo (自摸) 1', 'Men Qing (门清) 1']);
  });

  it('adds a one-suit colour on top', () => {
    // pairs that can't also be read as runs, or the four-chi reading would score higher
    expect(lines(evaluate('11m 44m 77m 22m 55m 88m 99m'))).toEqual(['Seven Pairs 2', 'Full Colour 4']);
    expect(lines(evaluate('11m 33m 55m 77m 99m EE SS'))).toEqual(['Seven Pairs 2', 'Half Colour 2']);
  });

  it('needs seven different pairs: four of a tile is not two pairs', () => {
    expect(evaluate('1111m 33m 55p 77p 99s 22s').status).toBe('notAWin');
  });

  it('is a house rule: when it is off the hand is not a win, and a note points to Table settings', () => {
    const result = evaluate(SEVEN, { houseRules: { sevenPairs: false } });

    expect(result).toMatchObject({
      status: 'notAWin',
      notes: [{ text: 'Seven pairs is switched off at this table. Turn it on in Table settings to score it.', ruleId: 'seven-pairs' }],
    });
  });

  it('is not available with declared sets', () => {
    expect(evaluate('11m 33m 55p 77p 99s 2s', { declared: [{ kind: 'pong', tile: 'char-5' }] }).status).toBe('notAWin');
  });
});

describe('Thirteen Wonders', () => {
  // 1 and 9 of each suit, the four winds and three dragons, with one of them doubled (the 1 of characters)
  const WONDERS = '119m 19p 19s ESWNCFP';

  it('scores 13 tai', () => {
    const result = evaluate(WONDERS, { maxTai: 13 });

    expect(lines(result)).toEqual(['Thirteen Wonders 13']);
    expect(tai(result)).toEqual([13, 13]);
  });

  it.each([
    [5, 5],
    [6, 6],
    [8, 8],
    [10, 10],
    [13, 13],
  ] as [MaxTai, number][])('is capped at a %i-tai table: pays %i, capped from 13 where it has to be', (maxTai, paid) => {
    expect(tai(evaluate(WONDERS, { maxTai }))).toEqual([13, paid]);
  });

  it('needs all 13 different tiles', () => {
    expect(evaluate('119m 19p 19s ESWNCFF').status).toBe('notAWin');
  });
});

describe('Four Great Blessings and Four Lesser Blessings', () => {
  it('Four Great Blessings: all four wind Pongs is 5 tai, in place of the wind Pongs and Pongpong Hu', () => {
    // won on the last North, which completes a pong, so it is not also Hidden Treasure
    const result = evaluate('EEE SSS WWW 55m NNN');

    expect(lines(result)).toEqual(['Four Great Blessings 5', 'Half Colour 2']);
    expect(tai(result)).toEqual([7, 5]);
  });

  it('is a win as soon as the fourth wind is declared, with no other tiles needed', () => {
    const declared: DeclaredSet[] = [
      { kind: 'pong', tile: 'wind-east' },
      { kind: 'pong', tile: 'wind-south' },
      { kind: 'gang', tile: 'wind-west' },
      { kind: 'concealedGang', tile: 'wind-north' },
    ];
    const result = evaluate('', { declared });

    expect(lines(result)).toEqual(['Four Great Blessings 5']);
    expect(result.status === 'win' && result.reading).toBeNull();
  });

  it('three wind declared is not yet a win', () => {
    expect(
      evaluate('', {
        declared: [
          { kind: 'pong', tile: 'wind-east' },
          { kind: 'pong', tile: 'wind-south' },
          { kind: 'pong', tile: 'wind-west' },
        ],
      }).status,
    ).toBe('incomplete');
  });

  it('Four Lesser Blessings: three wind Pongs and a pair of the fourth is 2 tai net, not the seat and round wind Pongs on top', () => {
    // seat West, round East: the East and West pongs would score 1 each, and the net is 2 together
    expect(lines(evaluate('EEE SSS WWW 123m NN'))).toEqual(['Four Lesser Blessings 2', 'Half Colour 2']);
  });

  it('Four Lesser Blessings stacks with the rest of the hand', () => {
    expect(lines(evaluate('NN EEE SSS WWW 222m'))).toEqual(['Four Lesser Blessings 2', 'Pongpong Hu (对对胡) 2', 'Half Colour 2']);
  });
});

describe('the Max tai hands', () => {
  it('Hidden Treasure: four concealed Pongs, self-drawn, scores the Max tai', () => {
    const result = evaluate('111m 222p 333s 444m 55p', { winMethod: 'selfDraw', maxTai: 8 });

    expect(lines(result)).toEqual(['Hidden Treasure 8']);
    expect(tai(result)).toEqual([8, 8]);
  });

  it('Hidden Treasure on a discard needs the winning tile to be the pair, or the last Pong is exposed', () => {
    expect(lines(evaluate('111m 222p 333s 444m 55p'))).toEqual(['Hidden Treasure 5']); // the 5 makes the pair
    expect(lines(evaluate('111m 222p 333s 55p 444m'))).not.toContain('Hidden Treasure 5'); // the last 4 makes a pong
  });

  it('Hidden Treasure counts a concealed Gang as a concealed Pong, and an exposed Pong or Gang does not', () => {
    const concealed: DeclaredSet[] = [{ kind: 'concealedGang', tile: 'char-1' }];
    expect(lines(evaluate('222p 333s 444m 55p', { winMethod: 'selfDraw', declared: concealed }))).toEqual(['Hidden Treasure 5']);

    const exposed: DeclaredSet[] = [{ kind: 'pong', tile: 'char-1' }];
    expect(lines(evaluate('222p 333s 444m 55p', { winMethod: 'selfDraw', declared: exposed }))).not.toContain('Hidden Treasure 5');
  });

  it('All Honours: only winds and dragons, scores the Max tai', () => {
    expect(lines(evaluate('EEE SSS CCC FFF NN', { maxTai: 10 }))).toEqual(['All Honours 10']);
  });

  it('Eighteen Arhats: four Gangs, scores the Max tai', () => {
    const declared: DeclaredSet[] = [
      { kind: 'gang', tile: 'char-1' },
      { kind: 'gang', tile: 'char-5' },
      { kind: 'concealedGang', tile: 'circle-3' },
      { kind: 'concealedGang', tile: 'bamboo-7' },
    ];
    const result = evaluate('99s', { declared, maxTai: 6 });

    expect(lines(result)).toEqual(['Eighteen Arhats 6']);
    expect(tai(result)).toEqual([6, 6]);
  });

  it('three Gangs is not Eighteen Arhats', () => {
    const declared: DeclaredSet[] = [
      { kind: 'gang', tile: 'char-1' },
      { kind: 'gang', tile: 'char-5' },
      { kind: 'gang', tile: 'circle-3' },
    ];
    expect(lines(evaluate('456s 99s', { declared }))).not.toContain('Eighteen Arhats 5');
  });
});

describe('Men Qing', () => {
  const HAND = '123m 456p 789s EE CCC';

  it('adds +1 tai to a self-drawn win with no discard taken, on top of Zi Mo', () => {
    expect(lines(evaluate(HAND, { winMethod: 'selfDraw' }))).toEqual(['Dragon Pong (中) 1', 'Zi Mo (自摸) 1', 'Men Qing (门清) 1']);
  });

  it('needs a self-draw: a discard win has none', () => {
    expect(lines(evaluate(HAND))).toEqual(['Dragon Pong (中) 1']);
  });

  it('is lost by declaring a Chi, a Pong or an exposed Gang, which take a discard', () => {
    for (const kind of ['chi', 'pong', 'gang'] as const) {
      const declared: DeclaredSet[] = [{ kind, tile: 'char-1' }];
      expect(lines(evaluate('456p 789s EE CCC', { winMethod: 'selfDraw', declared }))).not.toContain('Men Qing (门清) 1');
    }
  });

  it('is kept by a concealed Gang, which is all drawn yourself', () => {
    const declared: DeclaredSet[] = [{ kind: 'concealedGang', tile: 'char-1' }];
    expect(lines(evaluate('456p 789s EE CCC', { winMethod: 'selfDraw', declared }))).toContain('Men Qing (门清) 1');
  });

  it('is a house rule: with it off there is no extra tai', () => {
    expect(lines(evaluate(HAND, { winMethod: 'selfDraw', houseRules: { menQing: false } }))).toEqual([
      'Dragon Pong (中) 1',
      'Zi Mo (自摸) 1',
    ]);
  });
});

describe('Robbing the Gang', () => {
  it('adds +1 tai to a discard win', () => {
    expect(lines(evaluate('123m 456p 789s EE CCC', { robbedGang: true }))).toEqual(['Dragon Pong (中) 1', 'Robbing the Gang (抢杠) 1']);
  });

  it('does nothing on a self-draw, which robs nobody', () => {
    expect(lines(evaluate('123m 456p 789s EE CCC', { winMethod: 'selfDraw', robbedGang: true }))).not.toContain(
      'Robbing the Gang (抢杠) 1',
    );
  });
});
