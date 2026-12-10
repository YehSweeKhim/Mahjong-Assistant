// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { STANDARD_TILES, type DeclaredSet, type TileId } from '@/rules';
import { addTile, canAdd, canDeclare, copiesUsed, EMPTY_RACK, handCapacity, removeTileAt, setWinningTile, type Rack } from './rack';

const build = (ids: TileId[]): Rack => ids.reduce((rack, id) => addTile(rack, id), EMPTY_RACK);

describe('The hand rack', () => {
  it('lists the 34 standard tiles: 9 characters, 9 circles, 9 bamboos, 4 winds, 3 dragons', () => {
    expect(STANDARD_TILES).toHaveLength(34);
    expect(STANDARD_TILES.filter((t) => t.suit === 'char')).toHaveLength(9);
    expect(STANDARD_TILES.filter((t) => t.suit === 'honour')).toHaveLength(7);
  });

  it('keeps the tiles sorted by suit then rank, and the newest tile is the winning tile', () => {
    const rack = build(['bamboo-3', 'char-7', 'wind-east', 'char-2']);

    expect(rack.tiles).toEqual(['char-2', 'char-7', 'bamboo-3', 'wind-east']);
    expect(rack.tiles[rack.winIndex]).toBe('char-2');
  });

  it('with copies of the newest tile, the winning tile is one of them', () => {
    const rack = build(['char-5', 'char-9', 'char-5']);

    expect(rack.tiles).toEqual(['char-5', 'char-5', 'char-9']);
    expect(rack.tiles[rack.winIndex]).toBe('char-5');
  });

  it('never takes a 5th copy of a tile, or a 15th tile', () => {
    const four = build(['dragon-red', 'dragon-red', 'dragon-red', 'dragon-red']);
    expect(addTile(four, 'dragon-red')).toBe(four);
    expect(copiesUsed(four, 'dragon-red')).toBe(4);

    const full = build([
      'char-1',
      'char-2',
      'char-3',
      'char-4',
      'char-5',
      'char-6',
      'char-7',
      'char-8',
      'char-9',
      'circle-1',
      'circle-2',
      'circle-3',
      'circle-4',
      'circle-5',
    ]);
    expect(full.tiles).toHaveLength(14);
    expect(addTile(full, 'circle-6')).toBe(full);
  });

  it('moves the winning tile to any tile in the rack', () => {
    const rack = setWinningTile(build(['char-1', 'char-2', 'char-3']), 0);

    expect(rack.tiles[rack.winIndex]).toBe('char-1');
  });

  it('removing a tile keeps the winning tile on the same tile, or falls back to the last tile if it was removed', () => {
    const rack = build(['char-1', 'char-2', 'char-3']); // winning: char-3 at index 2

    const withoutFirst = removeTileAt(rack, 0);
    expect(withoutFirst.tiles).toEqual(['char-2', 'char-3']);
    expect(withoutFirst.tiles[withoutFirst.winIndex]).toBe('char-3');

    const withoutWinner = removeTileAt(rack, 2);
    expect(withoutWinner.tiles[withoutWinner.winIndex]).toBe('char-2');

    expect(removeTileAt(build(['char-1']), 0)).toEqual(EMPTY_RACK);
  });
});

describe('The hand rack with declared sets', () => {
  const pong = (tile: TileId): DeclaredSet => ({ kind: 'pong', tile });
  const gang = (tile: TileId): DeclaredSet => ({ kind: 'gang', tile });
  const chi = (tile: TileId): DeclaredSet => ({ kind: 'chi', tile });

  it('holds 14 concealed tiles, less 3 for every declared set, a Gang included', () => {
    expect(handCapacity([])).toBe(14);
    expect(handCapacity([pong('char-1')])).toBe(11);
    expect(handCapacity([gang('char-1'), chi('circle-2')])).toBe(8);
  });

  it('counts the tiles in sets towards the 4 copies of a tile: a Pong leaves 1, a Gang leaves 0, a Chi uses 1 of each', () => {
    const rack = build(['char-1']);
    expect(copiesUsed(rack, 'char-1', [pong('char-1')])).toBe(4);
    expect(copiesUsed(EMPTY_RACK, 'char-1', [gang('char-1')])).toBe(4);
    expect(copiesUsed(EMPTY_RACK, 'char-2', [chi('char-1')])).toBe(1);
    expect(canAdd(rack, 'char-1', [pong('char-1')])).toBe(false);
    expect(canAdd(rack, 'char-2', [pong('char-1')])).toBe(true);
  });

  it('refuses a tile once the concealed rack is full for the sets declared', () => {
    const eleven = build([
      'char-1',
      'char-2',
      'char-3',
      'circle-1',
      'circle-2',
      'circle-3',
      'bamboo-1',
      'bamboo-2',
      'bamboo-3',
      'wind-east',
      'wind-east',
    ]);
    expect(canAdd(eleven, 'wind-south', [pong('dragon-red')])).toBe(false);
    expect(canAdd(eleven, 'wind-south', [])).toBe(true);
  });

  describe('canDeclare', () => {
    it('allows a set when its tiles are free and there is room', () => {
      expect(canDeclare(EMPTY_RACK, pong('char-5'), [])).toBe(true);
      expect(canDeclare(EMPTY_RACK, gang('char-5'), [])).toBe(true);
      expect(canDeclare(EMPTY_RACK, chi('char-5'), [])).toBe(true);
    });

    it('needs enough free copies: a Gang needs 4, a Pong 3, and a Chi 1 of each of its tiles', () => {
      const one = build(['char-5']);
      expect(canDeclare(one, gang('char-5'), [])).toBe(false);
      expect(canDeclare(one, pong('char-5'), [])).toBe(true);
      const two = build(['char-5', 'char-5']);
      expect(canDeclare(two, pong('char-5'), [])).toBe(false);
      const fourSixes = build(['char-6', 'char-6', 'char-6', 'char-6']);
      expect(canDeclare(fourSixes, chi('char-5'), [])).toBe(false);
    });

    it('counts copies already in other sets', () => {
      expect(canDeclare(EMPTY_RACK, pong('char-5'), [pong('char-5')])).toBe(false);
      // two chis of 5-6-7 use two of each; two more 6s in the rack make four, so a third 5-6-7 would need a fifth 6
      expect(canDeclare(build(['char-6', 'char-6']), chi('char-5'), [chi('char-5'), chi('char-5')])).toBe(false);
    });

    it('allows at most four sets', () => {
      const four = [pong('char-1'), pong('char-2'), pong('char-3'), pong('char-4')];
      expect(canDeclare(EMPTY_RACK, pong('char-5'), four)).toBe(false);
    });

    it('needs room: the concealed tiles already tapped in must still fit once 3 are taken off', () => {
      const twelve = build([
        'char-1',
        'char-2',
        'char-3',
        'circle-1',
        'circle-2',
        'circle-3',
        'bamboo-1',
        'bamboo-2',
        'bamboo-3',
        'wind-east',
        'wind-east',
        'wind-south',
      ]);
      expect(canDeclare(twelve, pong('dragon-red'), [])).toBe(false);
      expect(canDeclare(build(twelve.tiles.slice(0, 11)), pong('dragon-red'), [])).toBe(true);
    });
  });
});
