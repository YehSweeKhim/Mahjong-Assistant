// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { tilesFromCode, type TileId } from '@/rules';
import { handGroups } from './handGroups';

/** The rack keeps tiles in number order; group them as the hand reads */
function grouped(code: string, order: (tiles: TileId[]) => TileId[] = (t) => [...t].sort()) {
  const tiles = order(tilesFromCode(code).flat());
  return handGroups(tiles)?.map((group) => group.map((i) => tiles[i]!.replace(/^\w+-/, '')).join(''));
}

describe('a whole hand in its sets', () => {
  it('pulls the sets of a full colour apart again, then the pair', () => {
    expect(grouped('123m 456m 789m 234m 55m')).toEqual(['123', '234', '456', '789', '55']);
  });

  it('shows seven pairs as pairs', () => {
    expect(grouped('11m 33m 55p 77p 99s 22s EE')).toHaveLength(7);
  });

  it('has nothing to group when the tiles do not split into sets', () => {
    expect(grouped('147m 258p 369s ESWN C')).toBeUndefined();
  });

  it('nor while tiles are still to come', () => {
    expect(grouped('123m 456m 789m')).toBeUndefined();
  });
});
