// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { tilesFromCode } from '@/rules';

describe('tilesFromCode', () => {
  it('reads suits and honours, one group per word', () => {
    expect(tilesFromCode('123m 99p EEE CC')).toEqual([
      ['char-1', 'char-2', 'char-3'],
      ['circle-9', 'circle-9'],
      ['wind-east', 'wind-east', 'wind-east'],
      ['dragon-red', 'dragon-red'],
    ]);
  });

  it('reads bamboo, the other winds and the other dragons', () => {
    expect(tilesFromCode('5s SWN FP')).toEqual([['bamboo-5'], ['wind-south', 'wind-west', 'wind-north'], ['dragon-green', 'dragon-white']]);
  });

  it('is empty for no tiles, and refuses a tile it does not know', () => {
    expect(tilesFromCode('')).toEqual([]);
    expect(() => tilesFromCode('123x')).toThrow(/Bad tile code/);
  });
});
