// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { chiStart, concealedTilesNeeded, declaredSetTiles, type DeclaredSet } from '@/rules';
import { declaredMeld } from '@/rules/hand/declaredSets';

const chi = (tile: DeclaredSet['tile']): DeclaredSet => ({ kind: 'chi', tile });
const pong = (tile: DeclaredSet['tile']): DeclaredSet => ({ kind: 'pong', tile });

describe("a declared set's tiles", () => {
  it('a Chi is three in a row from its lowest tile', () => {
    expect(declaredSetTiles(chi('circle-3'))).toEqual(['circle-3', 'circle-4', 'circle-5']);
  });

  it('a Pong is three of a tile, and a Gang or concealed Gang is four', () => {
    expect(declaredSetTiles(pong('wind-east'))).toEqual(['wind-east', 'wind-east', 'wind-east']);
    expect(declaredSetTiles({ kind: 'gang', tile: 'char-5' })).toHaveLength(4);
    expect(declaredSetTiles({ kind: 'concealedGang', tile: 'dragon-red' })).toHaveLength(4);
  });
});

describe('chiStart', () => {
  it('starts a run at the tile tapped', () => {
    expect(chiStart('bamboo-2')).toBe('bamboo-2');
    expect(chiStart('char-7')).toBe('char-7');
  });

  it('clamps an 8 or a 9 to 7-8-9', () => {
    expect(chiStart('circle-8')).toBe('circle-7');
    expect(chiStart('circle-9')).toBe('circle-7');
  });

  it('gives nothing for a wind or a dragon, which make no runs', () => {
    expect(chiStart('wind-south')).toBeUndefined();
    expect(chiStart('dragon-green')).toBeUndefined();
  });
});

describe('declaredMeld', () => {
  it('locks a Chi as a Chi', () => {
    expect(declaredMeld(chi('char-1'))).toEqual({ kind: 'chi', tiles: ['char-1', 'char-2', 'char-3'], declared: 'chi' });
  });

  it('locks a Pong, a Gang and a concealed Gang as a Pong, because a Gang scores as its Pong', () => {
    expect(declaredMeld(pong('char-9'))).toEqual({ kind: 'pong', tiles: ['char-9', 'char-9', 'char-9'], declared: 'pong' });
    expect(declaredMeld({ kind: 'gang', tile: 'char-9' }).kind).toBe('pong');
    expect(declaredMeld({ kind: 'concealedGang', tile: 'char-9' }).kind).toBe('pong');
  });
});

describe('concealedTilesNeeded', () => {
  it('is 14 with nothing declared, and 3 fewer for each declared set, a Gang included', () => {
    expect(concealedTilesNeeded([])).toBe(14);
    expect(concealedTilesNeeded([chi('char-1')])).toBe(11);
    expect(concealedTilesNeeded([pong('char-9'), { kind: 'gang', tile: 'wind-east' }])).toBe(8);
    expect(concealedTilesNeeded([pong('char-9'), pong('char-8'), pong('char-7'), { kind: 'concealedGang', tile: 'wind-east' }])).toBe(2);
  });
});
