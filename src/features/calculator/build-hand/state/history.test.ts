// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { handReducer, INITIAL_HAND, playedHand, type HandAction, type HandState } from './history';
import { GUIDE_ENTRIES, STANDARD_TILES, tilesFromCode, type BonusTileId, type DeclaredSet, type TileId } from '@/rules';

const run = (actions: HandAction[], from: HandState = INITIAL_HAND) => actions.reduce(handReducer, from);
const add = (index: number): HandAction => ({ type: 'add', id: STANDARD_TILES[index % STANDARD_TILES.length]!.id });

describe('Hand history (Undo)', () => {
  it('keeps at most 50 changes to step back through', () => {
    // 14 adds, then alternate removing and adding: 51 changes in all
    const changes: HandAction[] = Array.from({ length: 14 }, (_, i) => add(i));
    while (changes.length < 51) changes.push({ type: 'remove', index: 0 }, add(changes.length));
    const state = run(changes.slice(0, 51));

    expect(state.past).toHaveLength(50);
  });

  it('undoes a Clear, bringing the whole hand back', () => {
    const built = run([add(0), add(1), add(2)]);
    const cleared = handReducer(built, { type: 'clear' });

    expect(cleared.rack.tiles).toEqual([]);
    expect(handReducer(cleared, { type: 'undo' }).rack).toEqual(built.rack);
  });

  it('records nothing for a change that changes nothing', () => {
    const full = run(Array.from({ length: 14 }, (_, i) => add(i)));

    expect(handReducer(full, add(20))).toBe(full); // a 15th tile is refused
    expect(handReducer(full, { type: 'setWinning', index: full.rack.winIndex })).toBe(full); // already the winning tile
    expect(handReducer(INITIAL_HAND, { type: 'clear' })).toBe(INITIAL_HAND); // clearing an empty hand
    expect(handReducer(INITIAL_HAND, { type: 'undo' })).toBe(INITIAL_HAND); // nothing to undo
  });

  it('undo steps back one change at a time, in order', () => {
    const state = run([add(0), add(1), { type: 'setWinning', index: 0 }]);

    const once = handReducer(state, { type: 'undo' });
    expect(once.rack.winIndex).toBe(1);
    expect(handReducer(once, { type: 'undo' }).rack.tiles).toHaveLength(1);
  });

  describe('the seat belongs to the hand', () => {
    it('starts in the East seat', () => {
      expect(INITIAL_HAND.seatWind).toBe('east');
    });

    it('choosing a seat is one change that Undo steps back', () => {
      const seated = handReducer(INITIAL_HAND, { type: 'setSeat', wind: 'south' });
      expect(seated.seatWind).toBe('south');

      expect(handReducer(seated, { type: 'undo' }).seatWind).toBe('east');
    });

    it('choosing the seat you already have records nothing', () => {
      expect(handReducer(INITIAL_HAND, { type: 'setSeat', wind: 'east' })).toBe(INITIAL_HAND);
    });

    it('Clear puts the seat back to East, and Undo brings back the tiles and the seat together', () => {
      const built = run([{ type: 'setSeat', wind: 'south' }, add(0), add(1)]);
      const cleared = handReducer(built, { type: 'clear' });

      expect(cleared.rack.tiles).toEqual([]);
      expect(cleared.seatWind).toBe('east');

      const restored = handReducer(cleared, { type: 'undo' });
      expect(restored.rack).toEqual(built.rack);
      expect(restored.seatWind).toBe('south');
    });

    it('Clear on an empty hand still resets a chosen seat, and can be undone', () => {
      const seated = handReducer(INITIAL_HAND, { type: 'setSeat', wind: 'west' });
      const cleared = handReducer(seated, { type: 'clear' });

      expect(cleared.seatWind).toBe('east');
      expect(handReducer(cleared, { type: 'undo' }).seatWind).toBe('west');
    });
  });

  describe('bonus tiles', () => {
    const toggle = (id: BonusTileId): HandAction => ({ type: 'toggleBonus', id });

    it('start empty, and a tap holds a tile or lets it go again', () => {
      expect(INITIAL_HAND.bonus).toEqual({ tiles: [], heldAtStart: false, robbedFlower: false });
      const held = run([toggle('animal-cat'), toggle('flower-red-2')]);
      expect(held.bonus.tiles).toEqual(['animal-cat', 'flower-red-2']);
      expect(run([toggle('animal-cat')], held).bonus.tiles).toEqual(['flower-red-2']);
    });

    it('each change is a step Undo brings back, and Undo restores the tiles with the rest of the hand', () => {
      const state = run([add(0), toggle('animal-cat'), toggle('animal-rat')]);

      const once = handReducer(state, { type: 'undo' });
      expect(once.bonus.tiles).toEqual(['animal-cat']);
      expect(once.rack.tiles).toHaveLength(1);
    });

    it('Clear lets them all go, and Undo brings them back', () => {
      const state = run([toggle('animal-cat'), { type: 'setHeldAtStart', on: true }]);
      const cleared = handReducer(state, { type: 'clear' });

      expect(cleared.bonus).toEqual(INITIAL_HAND.bonus);
      expect(handReducer(cleared, { type: 'undo' }).bonus).toEqual(state.bonus);
    });

    it('can say they were held in the starting tiles, and that the last flower was robbed', () => {
      const state = run([
        { type: 'setHeldAtStart', on: true },
        { type: 'setRobbedFlower', on: true },
      ]);

      expect(state.bonus).toMatchObject({ heldAtStart: true, robbedFlower: true });
      expect(state.past).toHaveLength(2);
    });

    it('records nothing when a switch is set to what it already is', () => {
      expect(handReducer(INITIAL_HAND, { type: 'setHeldAtStart', on: false })).toBe(INITIAL_HAND);
      expect(handReducer(INITIAL_HAND, { type: 'setRobbedFlower', on: false })).toBe(INITIAL_HAND);
    });
  });

  describe('declared sets', () => {
    const declare = (kind: DeclaredSet['kind'], tile: TileId): HandAction => ({ type: 'declare', set: { kind, tile } });

    it('start empty, and a declared set is one change Undo can step back', () => {
      expect(INITIAL_HAND.sets).toEqual([]);
      const state = run([declare('pong', 'char-5')]);
      expect(state.sets).toEqual([{ kind: 'pong', tile: 'char-5' }]);
      expect(handReducer(state, { type: 'undo' }).sets).toEqual([]);
    });

    it('refuses a set whose tiles are not free, recording nothing', () => {
      const state = run([declare('pong', 'char-5')]);
      expect(handReducer(state, declare('gang', 'char-5'))).toBe(state);
    });

    it('stops a tapped-in tile at the room the sets leave, and the tiles in sets count towards 4 copies', () => {
      const withPong = run([declare('pong', 'char-5')]);
      expect(handReducer(withPong, { type: 'add', id: 'char-5' }).rack.tiles).toEqual(['char-5']);
      const two = handReducer(withPong, { type: 'add', id: 'char-5' });
      expect(handReducer(two, { type: 'add', id: 'char-5' })).toBe(two);

      const full = run([declare('pong', 'char-1'), ...Array.from({ length: 11 }, (_, i) => add(i + 5))]);
      expect(full.rack.tiles).toHaveLength(11);
      expect(handReducer(full, add(40))).toBe(full);
    });

    it('takes one tile out of a set, putting the rest in the hand, and Undo puts the set back', () => {
      const state = run([declare('pong', 'char-5'), declare('chi', 'circle-2')]);
      const opened = handReducer(state, { type: 'removeFromSet', index: 1, tile: 1 });
      expect(opened.sets).toEqual([{ kind: 'pong', tile: 'char-5' }]);
      expect(opened.rack.tiles).toEqual(['circle-2', 'circle-4']);
      expect(handReducer(opened, { type: 'undo' }).sets).toEqual(state.sets);
    });

    it('can put 胡 on a tile in a set of a whole hand, keeping the set, and score it as not taken', () => {
      const whole = run([declare('chi', 'circle-2'), ...Array.from({ length: 11 }, (_, i) => add(i + 5))]);
      const picked = handReducer(whole, { type: 'setWinningInSet', index: 0, tile: 2 });

      expect(picked.sets).toEqual(whole.sets);
      expect(playedHand(picked)).toMatchObject({ declared: [], winningTile: 'circle-4' });
      expect(playedHand(picked).tiles).toHaveLength(14);
      // and a loose tile takes it back, the set declared as before
      const back = handReducer(picked, { type: 'setWinning', index: picked.rack.winIndex });
      expect(playedHand(back).declared).toEqual(whole.sets);
    });

    it.each(['gang', 'concealedGang'] as const)('puts no 胡 in a %s, even on a whole hand', (kind) => {
      // eleven tiles that don't include the Gang's own, which are all in use
      const whole = run([declare(kind, 'circle-2'), ...Array.from({ length: 11 }, (_, i) => add(i + 15))]);
      expect(whole.rack.tiles).toHaveLength(11);

      expect(handReducer(whole, { type: 'setWinningInSet', index: 0, tile: 0 })).toBe(whole);
    });

    it('puts no 胡 in a set while tiles are still to come', () => {
      const state = run([declare('chi', 'circle-2')]);
      expect(handReducer(state, { type: 'setWinningInSet', index: 0, tile: 0 })).toBe(state);
    });

    it('Clear lets go of them, and Undo brings them back with the rest of the hand', () => {
      const state = run([add(0), declare('pong', 'char-5')]);
      const cleared = handReducer(state, { type: 'clear' });
      expect(cleared.sets).toEqual([]);
      const back = handReducer(cleared, { type: 'undo' });
      expect(back.sets).toEqual(state.sets);
      expect(back.rack).toEqual(state.rack);
    });

    it('ignores a set that is not there', () => {
      expect(handReducer(INITIAL_HAND, { type: 'removeFromSet', index: 3, tile: 0 })).toBe(INITIAL_HAND);
    });
  });

  describe('robbing the Gang', () => {
    it('starts off, and turning it on is one change Undo can step back', () => {
      expect(INITIAL_HAND.robbedGang).toBe(false);
      const state = run([{ type: 'setRobbedGang', on: true }]);
      expect(state.robbedGang).toBe(true);
      expect(handReducer(state, { type: 'undo' }).robbedGang).toBe(false);
    });

    it('records nothing when set to what it already is', () => {
      expect(handReducer(INITIAL_HAND, { type: 'setRobbedGang', on: false })).toBe(INITIAL_HAND);
    });

    it('Clear turns it off, and Undo brings it back', () => {
      const state = run([{ type: 'setRobbedGang', on: true }]);
      const cleared = handReducer(state, { type: 'clear' });
      expect(cleared.robbedGang).toBe(false);
      expect(handReducer(cleared, { type: 'undo' }).robbedGang).toBe(true);
    });
  });

  describe('loading a Guide example', () => {
    const examples = GUIDE_ENTRIES.filter((e) => e.example).map((e) => [e.ruleId, e.example!] as const);

    it.each(examples)('%s: fills the rack, sets and bonus tiles, with the right winning tile', (_, example) => {
      const state = handReducer(INITIAL_HAND, { type: 'load', example });
      const tiles = tilesFromCode(example.tiles ?? '').flat();

      expect([...state.rack.tiles].sort()).toEqual([...tiles].sort());
      expect(state.rack.tiles[state.rack.winIndex]).toBe(example.winningTile ?? tiles.at(-1));
      expect(state.sets).toEqual(example.declared ?? []);
      expect(state.bonus.tiles).toEqual(example.bonus ?? []);
      expect(state.bonus.robbedFlower).toBe(example.robbedFlower ?? false);
      expect(state.robbedGang).toBe(example.robbedGang ?? false);
      expect(state.seatWind).toBe(example.seatWind ?? 'west');
    });

    it('is one change, so Undo brings your own hand back', () => {
      const mine = run([add(0), add(1)]);
      const loaded = handReducer(mine, { type: 'load', example: examples[0]![1] });

      expect(handReducer(loaded, { type: 'undo' }).rack).toEqual(mine.rack);
    });

    it('replaces the whole hand, leaving nothing of what was there', () => {
      const mine = run([
        { type: 'declare', set: { kind: 'pong', tile: 'char-9' } },
        { type: 'toggleBonus', id: 'animal-cat' },
        { type: 'setRobbedGang', on: true },
      ]);
      const loaded = handReducer(mine, { type: 'load', example: { tiles: '123m 456p 789s EE CCC' } });

      expect(loaded.sets).toEqual([]);
      expect(loaded.bonus.tiles).toEqual([]);
      expect(loaded.robbedGang).toBe(false);
    });
  });
});
