// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { angleFrom, nearestWind, turnTo } from './compassMath';

describe('angleFrom: where the pointer is around the dial, clockwise from the top', () => {
  it.each([
    ['straight up', 0, -50, 0],
    ['to the right', 50, 0, 90],
    ['straight down', 0, 50, 180],
    ['to the left', -50, 0, 270],
  ])('%s', (_, dx, dy, degrees) => {
    expect(angleFrom(dx, dy)).toBeCloseTo(degrees);
  });
});

describe('nearestWind: the seat the needle is pointing at (North at the top, East right, South bottom, West left)', () => {
  it.each([
    [0, 'north'],
    [44, 'north'],
    [46, 'east'],
    [90, 'east'],
    [180, 'south'],
    [270, 'west'],
    [316, 'north'],
    [360, 'north'],
    [-90, 'west'],
    [450, 'east'],
  ] as const)('%i degrees is %s', (degrees, wind) => {
    expect(nearestWind(degrees)).toBe(wind);
  });
});

describe('turnTo: the needle goes the shortest way round', () => {
  it('turns a quarter forward or back, never three quarters', () => {
    expect(turnTo(90, 'south')).toBe(180);
    expect(turnTo(90, 'north')).toBe(0);
    expect(turnTo(0, 'west')).toBe(-90);
    expect(turnTo(270, 'north')).toBe(360);
  });

  it('keeps counting round, so a second lap does not unwind', () => {
    expect(turnTo(360, 'east')).toBe(450);
    expect(turnTo(-90, 'south')).toBe(-180);
  });

  it('stays put when already there', () => {
    expect(turnTo(450, 'east')).toBe(450);
  });
});
