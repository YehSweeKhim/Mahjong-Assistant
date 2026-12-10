// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TABLE_SETTINGS,
  evaluateHand,
  type BonusTileId,
  type DeclaredSet,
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
  windPairPingHu?: boolean;
}

/** Evaluate a hand written as a tile code, saying which tile won it. Seat West and round East unless told otherwise. */
function evaluate(
  code: string,
  winningTile: TileId,
  { winMethod = 'discard', seatWind = 'west', roundWind = 'east', bonus = [], declared = [], windPairPingHu = false }: Options = {},
) {
  const settings: TableSettings = { ...DEFAULT_TABLE_SETTINGS, houseRules: { ...DEFAULT_TABLE_SETTINGS.houseRules, windPairPingHu } };
  return evaluateHand({ tiles: tiles(code), winningTile, winMethod, seatWind, roundWind, bonus: { tiles: bonus }, declared }, settings);
}

const lines = (result: ReturnType<typeof evaluate>) => (result.status === 'win' ? result.taiLines.map((l) => `${l.name} ${l.tai}`) : []);
const noteList = (result: ReturnType<typeof evaluate>) => (result.status === 'incomplete' ? [] : (result.notes ?? []));
const notes = (result: ReturnType<typeof evaluate>) => noteList(result).map((n) => n.text);
const noteRules = (result: ReturnType<typeof evaluate>) => noteList(result).map((n) => n.ruleId);

// Four chis and a pair of 5 circles; the code's last group is the pair
const BASE = '234m 456p 678s 345s 55p';

describe('Ping Hu: four Chis and a pair is 4 tai', () => {
  it('scores 4 tai on a discard won on a two-sided wait', () => {
    // 2-3 waiting on the 1 or the 4, and the 4 wins
    const result = evaluate(BASE, 'char-4');

    expect(lines(result)).toEqual(['Ping Hu (平胡) 4']);
    expect(notes(result)).toEqual([]);
  });

  it('adds Zi Mo and Men Qing on a self-draw: 6 tai in all', () => {
    expect(lines(evaluate(BASE, 'char-4', { winMethod: 'selfDraw' }))).toEqual(['Ping Hu (平胡) 4', 'Zi Mo (自摸) 1', 'Men Qing (门清) 1']);
  });

  it('is capped at the Max tai like any hand', () => {
    const result = evaluate('234m 345m 456m 678m 99m', 'char-4', { winMethod: 'selfDraw' });

    // Full Colour 4 + Ping Hu 4 + Zi Mo 1 + Men Qing 1 = 10, capped at 5
    expect(result.status === 'win' && [result.uncappedTai, result.tai]).toEqual([10, 5]);
  });

  it('is not Ping Hu when any set is a Pong', () => {
    expect(lines(evaluate('111m 456p 678s 345s 55p', 'char-1', { winMethod: 'selfDraw' }))).not.toContain('Ping Hu (平胡) 4');
  });
});

describe('Ping Hu: the wait', () => {
  // [description, hand code, the winning tile]
  const DISQUALIFYING: [string, string, TileId, string][] = [
    ['an edge wait on a 3 (1-2 waiting for the 3)', '123m 456p 678s 345s 55p', 'char-3', 'an edge wait'],
    ['an edge wait on a 7 (8-9 waiting for the 7)', '789m 456p 678s 345s 55p', 'char-7', 'an edge wait'],
    ['a middle wait (2-4 waiting for the 3)', BASE, 'char-3', 'a middle wait'],
    ['a pair wait (the winning tile makes the pair)', '234m 456p 678s 345s 99p', 'circle-9', 'a pair wait'],
  ];

  it.each(DISQUALIFYING)('a discard won on %s is not Ping Hu', (_, code, winningTile) => {
    const result = evaluate(code, winningTile);

    expect(lines(result)).not.toContain('Ping Hu (平胡) 4');
    expect(result.status).toBe('notAWin'); // 0 tai: a chicken hand
  });

  it.each(DISQUALIFYING)('a self-draw won on %s is still Ping Hu: any wait is fine', (_, code, winningTile) => {
    expect(lines(evaluate(code, winningTile, { winMethod: 'selfDraw' }))).toContain('Ping Hu (平胡) 4');
  });

  it.each([
    ['the low end of a run', BASE, 'char-2'],
    ['the high end of a run', BASE, 'char-4'],
    ['the low end of 4-5-6, waiting on a 4 or a 7', BASE, 'circle-4'],
    ['the high end of 6-7-8, waiting on a 5 or a 8', BASE, 'bamboo-8'],
  ] as [string, string, TileId][])('a discard won on %s is a two-sided wait', (_, code, winningTile) => {
    expect(lines(evaluate(code, winningTile))).toContain('Ping Hu (平胡) 4');
  });

  it('takes the best way to read the winning tile: it is two-sided if any set it could complete is', () => {
    // the 4 of 2-3-4 (two-sided) and the 4 of 3-4-5 (middle) are both in this hand
    expect(lines(evaluate('234m 345m 456p 678s 99p', 'char-4'))).toContain('Ping Hu (平胡) 4');
  });

  it('says what happened and how to fix it, in one line', () => {
    expect(notes(evaluate('123m 456p 678s 345s 55p', 'char-3'))).toEqual([
      'Not Ping Hu: won on a discard, and 3 Characters completes an edge wait. Ping Hu needs a two-sided wait.',
    ]);
    expect(notes(evaluate(BASE, 'char-3'))).toEqual([
      'Not Ping Hu: won on a discard, and 3 Characters completes a middle wait. Ping Hu needs a two-sided wait.',
    ]);
    expect(notes(evaluate('234m 456p 678s 345s 99p', 'circle-9'))).toEqual([
      'Not Ping Hu: won on a discard, and 9 Circles completes a pair wait. Ping Hu needs a two-sided wait.',
    ]);
  });

  it('points each note at the rule it is about, so it can link to the Guide', () => {
    expect(noteRules(evaluate(BASE, 'char-3'))).toEqual(['ping-hu']);
    expect(noteRules(evaluate(BASE, 'char-4', { bonus: ['flower-red-1'] }))).toEqual(['smelly-ping-hu']);
  });

  it('puts the note on a hand that is not a win, so the player sees why', () => {
    const result = evaluate('123m 456p 678s 345s 55p', 'char-3');

    expect(result.status === 'notAWin' && result.notes).toHaveLength(1);
  });
});

describe('Smelly Ping Hu: any bonus tile makes it 1 tai', () => {
  it('a flower for another seat scores nothing itself but downgrades to Smelly Ping Hu, 1 tai', () => {
    const result = evaluate(BASE, 'char-4', { bonus: ['flower-red-1'] });

    expect(lines(result)).toEqual(['Smelly Ping Hu (臭平胡) 1']);
    expect(notes(result)).toEqual(['Smelly Ping Hu: 1 tai, because you hold bonus tiles. Without them this is Ping Hu, 4 tai.']);
  });

  it('adds the bonus tiles that score on top of the 1 tai', () => {
    // seat West: the 3 flower is yours, and each animal is +1
    expect(lines(evaluate(BASE, 'char-4', { bonus: ['flower-red-3'] }))).toEqual(['Smelly Ping Hu (臭平胡) 1', 'Your Flower (Red 3) 1']);
    expect(lines(evaluate(BASE, 'char-4', { bonus: ['animal-cat'] }))).toEqual(['Smelly Ping Hu (臭平胡) 1', 'Cat 1']);
  });

  it('a smelly Ping Hu still needs a two-sided wait on a discard', () => {
    expect(lines(evaluate(BASE, 'char-3', { bonus: ['flower-red-1'] }))).not.toContain('Smelly Ping Hu (臭平胡) 1');
  });

  it('is a win of 1 tai even when the flower scores nothing', () => {
    expect(evaluate(BASE, 'char-4', { bonus: ['flower-blue-4'] }).status).toBe('win');
  });
});

describe('Ping Hu: the pair', () => {
  it('may not be your seat wind', () => {
    const result = evaluate('234m 456p 678s 345s WW', 'char-4');

    expect(lines(result)).not.toContain('Ping Hu (平胡) 4');
    expect(notes(result)).toEqual([
      "Not Ping Hu: the pair is your seat wind (West wind). The pair of a Ping Hu can't be your seat wind or a dragon.",
    ]);
  });

  it('may not be a dragon', () => {
    const result = evaluate('234m 456p 678s 345s CC', 'char-4');

    expect(lines(result)).not.toContain('Ping Hu (平胡) 4');
    expect(notes(result)).toEqual([
      "Not Ping Hu: the pair is a dragon (Red dragon). The pair of a Ping Hu can't be your seat wind or a dragon.",
    ]);
  });

  it('may be the round wind only when Wind pair in Ping Hu is on', () => {
    const off = evaluate('234m 456p 678s 345s EE', 'char-4', { roundWind: 'east' });
    expect(lines(off)).not.toContain('Ping Hu (平胡) 4');
    expect(notes(off)).toEqual([
      'Not Ping Hu: the pair is the round wind (East wind). Turn on Wind pair in Ping Hu in Table settings to allow it.',
    ]);

    expect(lines(evaluate('234m 456p 678s 345s EE', 'char-4', { roundWind: 'east', windPairPingHu: true }))).toEqual(['Ping Hu (平胡) 4']);
  });

  it('is still refused as your seat wind when the round wind is the same and the rule is on', () => {
    const result = evaluate('234m 456p 678s 345s EE', 'char-4', { seatWind: 'east', roundWind: 'east', windPairPingHu: true });

    expect(lines(result)).not.toContain('Ping Hu (平胡) 4');
  });

  it('may be any other wind', () => {
    expect(lines(evaluate('234m 456p 678s 345s NN', 'char-4'))).toEqual(['Ping Hu (平胡) 4']);
  });

  it('may be a plain suit pair, even of a flower-free number', () => {
    expect(lines(evaluate('234m 456p 678s 345s 11s', 'char-4'))).toEqual(['Ping Hu (平胡) 4']);
  });
});

describe('Ping Hu with declared Chis', () => {
  const CHI_2: DeclaredSet = { kind: 'chi', tile: 'char-2' };

  it('counts declared Chis as Chis: three declared and one concealed set make Ping Hu', () => {
    const result = evaluate('456p 678s 345s 55p', 'circle-4', { declared: [CHI_2] });

    expect(lines(result)).toEqual(['Ping Hu (平胡) 4']);
  });

  it('judges the wait from the concealed tiles only, since a declared Chi was complete when it was declared', () => {
    // the 4 of the concealed 3-4-5 is a middle wait; the declared 2-3-4 was complete before the hand was won
    const result = evaluate('456p 678s 345s 55p', 'bamboo-4', { declared: [CHI_2] });

    expect(lines(result)).not.toContain('Ping Hu (平胡) 4');
  });

  it('is not Ping Hu when a declared set is a Pong', () => {
    expect(lines(evaluate('234m 456p 678s 55p', 'char-4', { declared: [{ kind: 'pong', tile: 'wind-north' }] }))).not.toContain(
      'Ping Hu (平胡) 4',
    );
  });
});
