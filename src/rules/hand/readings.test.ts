// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readHand } from '@/rules';
import { tiles } from '@/test/hands';

const setsOf = (code: string) =>
  readHand(tiles(code))
    .map((r) => [r.pair, ...r.sets.map((s) => `${s.kind}:${s.tiles[0]}`)].join(' '))
    .sort();

describe('readHand: every way to read 14 tiles as four sets and a pair', () => {
  it('finds the one reading of a plain hand', () => {
    expect(setsOf('123m 456p 789s EEE CC')).toEqual(['dragon-red chi:char-1 chi:circle-4 chi:bamboo-7 pong:wind-east']);
  });

  it('finds both readings of 111 222 333: three pongs, or three runs', () => {
    expect(setsOf('111222333m 456p EE')).toEqual(
      ['wind-east chi:char-1 chi:char-1 chi:char-1 chi:circle-4', 'wind-east pong:char-1 pong:char-2 pong:char-3 chi:circle-4'].sort(),
    );
  });

  it('picks only pairs that work: in 11123455m only the 5s can be the pair', () => {
    const readings = setsOf('11123455m 789p EEE');
    expect(readings.some((r) => r.startsWith('char-1 '))).toBe(false);
    expect(readings.some((r) => r.startsWith('char-5 '))).toBe(true);
  });

  it('reads only a count that makes sets and a pair: 13 tiles, or 17 that would make five sets and a pair, give no reading', () => {
    expect(readHand(tiles('123m 456p 789s EEE C'))).toEqual([]);
    expect(readHand(tiles('123m 456p 789s EEE SSS CC'))).toEqual([]);
  });

  it('reads the concealed tiles left once sets are declared: 11, 8, 5 or 2 tiles', () => {
    // three sets and a pair, with a fourth set declared
    expect(readHand(tiles('456p 789s EEE CC'))).toEqual([
      {
        sets: [
          { kind: 'chi', tiles: ['circle-4', 'circle-5', 'circle-6'] },
          { kind: 'chi', tiles: ['bamboo-7', 'bamboo-8', 'bamboo-9'] },
          { kind: 'pong', tiles: ['wind-east', 'wind-east', 'wind-east'] },
        ],
        pair: 'dragon-red',
      },
    ]);
    expect(readHand(tiles('789s CC'))[0]?.sets).toHaveLength(1);
    expect(readHand(tiles('CC'))).toEqual([{ sets: [], pair: 'dragon-red' }]);
  });

  it('gives no reading for a count that cannot be sets and a pair, such as 12 tiles', () => {
    expect(readHand(tiles('123m 456p 789s EEE'))).toEqual([]);
  });

  it('finds no reading when the tiles are not four sets and a pair', () => {
    expect(readHand(tiles('124m 456p 789s EEE CC'))).toEqual([]);
  });
});
