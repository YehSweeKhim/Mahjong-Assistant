import {
  declaredSetTiles,
  TILE_ORDER,
  tilesFromCode,
  type BonusTileId,
  type DeclaredSet,
  type GuideExample,
  type TileId,
  type Wind,
} from '@/rules';
import { groupTiles, placeTile, shownGroups, type Arranged } from './arrangement';
import { addTile, canDeclare, EMPTY_RACK, handCapacity, removeTileAt, setWinningTile, type Rack } from './rack';

/** The flowers and animals held beside the hand, and two facts about them that change what they pay. */
export interface BonusState {
  tiles: BonusTileId[];
  /** Held in the starting tiles, before replacing flowers: An Yao 2× doubles their Instant Payouts */
  heldAtStart: boolean;
  /** The 8th flower was robbed, so 7 flowers win at once */
  robbedFlower: boolean;
}

/** What belongs to one hand: the tiles tapped in, the sets declared, the seat they are scored from, and the bonus tiles. */
interface HandSnapshot {
  /** The concealed tiles; the sets declared are held apart in `sets` */
  rack: Rack;
  sets: DeclaredSet[];
  seatWind: Wind;
  bonus: BonusState;
  /** The winning tile was a gang being added to a pong, which another player robbed: +1 tai on a discard win */
  robbedGang: boolean;
  /** 胡 is on a tile of a declared set, rather than on a loose one (where the rack keeps it) */
  winInSet?: { set: number; tile: number };
  /** The groups the loose tiles are shown in since one was taken out of them (see arrangement.ts) */
  arranged?: Arranged;
  /** The round a loaded Guide example is scored in, for this hand only. Otherwise the table's round, which is saved with its settings */
  exampleRound?: Wind;
}

/** The hand plus earlier snapshots for Undo. Every change, Clear included, is one step back. */
export interface HandState extends HandSnapshot {
  past: HandSnapshot[];
}

export type HandAction =
  | { type: 'add'; id: TileId }
  | { type: 'remove'; index: number }
  | { type: 'setWinning'; index: number }
  | { type: 'declare'; set: DeclaredSet }
  /** Take one tile out of a declared set, which leaves the rest of it as loose tiles */
  | { type: 'removeFromSet'; index: number; tile: number }
  /** Put 胡 on a tile of a declared Chi or Pong */
  | { type: 'setWinningInSet'; index: number; tile: number }
  | { type: 'setSeat'; wind: Wind }
  | { type: 'toggleBonus'; id: BonusTileId }
  | { type: 'setHeldAtStart'; on: boolean }
  | { type: 'setRobbedFlower'; on: boolean }
  | { type: 'setRobbedGang'; on: boolean }
  /** Stop using the example's round: the player has set the table's round themselves */
  | { type: 'useTableRound' }
  /** Fill the hand from a Guide example, replacing whatever is there */
  | { type: 'load'; example: GuideExample }
  | { type: 'undo' }
  | { type: 'clear' };

const NO_BONUS: BonusState = {
  tiles: [],
  heldAtStart: false,
  robbedFlower: false,
};

export const INITIAL_HAND: HandState = { rack: EMPTY_RACK, sets: [], seatWind: 'east', bonus: NO_BONUS, robbedGang: false, past: [] };

/** How many changes Undo can step back through */
const UNDO_LIMIT = 50;

const sameSets = (a: DeclaredSet[], b: DeclaredSet[]) =>
  a.length === b.length && a.every((set, i) => set.kind === b[i]?.kind && set.tile === b[i]?.tile);

const sameBonus = (a: BonusState, b: BonusState) =>
  a.heldAtStart === b.heldAtStart &&
  a.robbedFlower === b.robbedFlower &&
  a.tiles.length === b.tiles.length &&
  a.tiles.every((id, i) => id === b.tiles[i]);

/** A Guide example as a hand: the winning tile is tapped in last, which is what makes it the winning tile. */
function handFrom(example: GuideExample): HandSnapshot {
  const sets = example.declared ?? [];
  const tiles = tilesFromCode(example.tiles ?? '').flat();
  const winningTile = example.winningTile ?? tiles.at(-1);
  const winningAt = winningTile ? tiles.lastIndexOf(winningTile) : -1;
  const ordered = winningTile && winningAt >= 0 ? [...tiles.slice(0, winningAt), ...tiles.slice(winningAt + 1), winningTile] : tiles;
  return {
    rack: ordered.reduce((rack, id) => addTile(rack, id, sets), EMPTY_RACK),
    sets,
    seatWind: example.seatWind ?? 'west',
    bonus: { tiles: example.bonus ?? [], heldAtStart: false, robbedFlower: example.robbedFlower ?? false },
    robbedGang: example.robbedGang ?? false,
    exampleRound: example.roundWind ?? 'east',
  };
}

/** The hand without its Undo history */
function snapshot({ rack, sets, seatWind, bonus, robbedGang, exampleRound, winInSet, arranged }: HandState): HandSnapshot {
  return { rack, sets, seatWind, bonus, robbedGang, exampleRound, winInSet, arranged };
}

/** The hand after one change (not Undo), before it is decided whether that change is worth a step. */
function change(state: HandState, action: Exclude<HandAction, { type: 'undo' }>): HandSnapshot {
  const { rack, sets, bonus } = state;
  const current = snapshot(state);
  switch (action.type) {
    // Anything that changes the tiles takes 胡 off a set: the hand it was picked in is gone
    case 'add': {
      const next = addTile(rack, action.id, sets);
      if (next === rack) return current;
      // A whole hand again reads itself; until then the new tile takes the first empty place
      const arranged = next.tiles.length < handCapacity(sets) ? current.arranged && placeTile(current.arranged, action.id) : undefined;
      return { ...current, rack: next, winInSet: undefined, arranged };
    }
    case 'remove': {
      const left = removeTileAt(rack, action.index);
      const groups = left.tiles.length > 0 ? shownGroups(state) : undefined;
      return { ...current, rack: left, winInSet: undefined, arranged: groups && groupTiles(groups, rack.tiles, action.index) };
    }
    case 'setWinning':
      return { ...current, rack: setWinningTile(rack, action.index), winInSet: undefined };
    case 'declare':
      // A set takes three places at once, so the tiles are laid out afresh
      return canDeclare(rack, action.set, sets)
        ? { ...current, sets: [...sets, action.set], winInSet: undefined, arranged: undefined }
        : current;
    case 'removeFromSet': {
      const set = sets[action.index];
      if (!set) return current;
      const left = sets.filter((_, i) => i !== action.index);
      const tiles = declaredSetTiles(set);
      const grown = tiles.filter((_, i) => i !== action.tile).reduce((held, id) => addTile(held, id, left), rack);
      // The tiles left over stay together, apart from any loose ones like them, with the gap where the tile was. A
      // Gang's three still fill the three places it had
      const group = tiles.map((id, i) => (i === action.tile ? null : id)).filter((id) => tiles.length === 3 || id !== null);
      const groups = shownGroups(state);
      const others = groups ? groupTiles(groups, rack.tiles) : rack.tiles.map((id) => [id]);
      return { ...current, sets: left, rack: grown, winInSet: undefined, arranged: [group, ...others] };
    }
    case 'setWinningInSet': {
      const kind = sets[action.index]?.kind;
      // A Gang can't be won with, and there is no winning tile until the hand is whole
      if ((kind !== 'chi' && kind !== 'pong') || rack.tiles.length !== handCapacity(sets)) return current;
      return { ...current, winInSet: { set: action.index, tile: action.tile } };
    }
    case 'setSeat':
      return { ...current, seatWind: action.wind };
    case 'toggleBonus':
      return {
        ...current,
        bonus: {
          ...bonus,
          tiles: bonus.tiles.includes(action.id) ? bonus.tiles.filter((id) => id !== action.id) : [...bonus.tiles, action.id],
        },
      };
    case 'setHeldAtStart':
      return { ...current, bonus: { ...bonus, heldAtStart: action.on } };
    case 'setRobbedFlower':
      return { ...current, bonus: { ...bonus, robbedFlower: action.on } };
    case 'setRobbedGang':
      return { ...current, robbedGang: action.on };
    case 'useTableRound':
      return { ...current, exampleRound: undefined };
    case 'load':
      return handFrom(action.example);
    case 'clear':
      return { rack: EMPTY_RACK, sets: [], seatWind: 'east', bonus: NO_BONUS, robbedGang: false };
  }
}

export function handReducer(state: HandState, action: HandAction): HandState {
  if (action.type === 'undo') {
    const previous = state.past.at(-1);
    return previous ? { ...previous, past: state.past.slice(0, -1) } : state;
  }
  const next = change(state, action);
  // Going back to the table's round is part of changing the round, not a step in building the hand
  if (action.type === 'useTableRound') return { ...next, past: state.past };
  // A change that changes nothing (a refused tile, the seat you already have, clearing a fresh hand) is not a step
  const sameRack = next.rack === state.rack || (next.rack.tiles.length === 0 && state.rack.tiles.length === 0);
  if (
    sameRack &&
    sameSets(next.sets, state.sets) &&
    next.seatWind === state.seatWind &&
    sameBonus(next.bonus, state.bonus) &&
    next.robbedGang === state.robbedGang &&
    next.exampleRound === state.exampleRound &&
    next.winInSet?.set === state.winInSet?.set &&
    next.winInSet?.tile === state.winInSet?.tile
  )
    return state;
  return { ...next, past: [...state.past, snapshot(state)].slice(-UNDO_LIMIT) };
}

/**
 * The hand as it is scored. A set holding 胡 was never taken from anyone, since its last tile is the winning one:
 * its tiles count as the player's own, and the other sets stay declared.
 */
export function playedHand({ rack, sets, winInSet }: Pick<HandSnapshot, 'rack' | 'sets' | 'winInSet'>) {
  const set = winInSet && sets[winInSet.set];
  if (!winInSet || !set) return { tiles: rack.tiles, declared: sets, winningTile: rack.tiles[rack.winIndex] };
  const opened = declaredSetTiles(set);
  return {
    tiles: [...rack.tiles, ...opened].sort((a, b) => (TILE_ORDER.get(a) ?? 0) - (TILE_ORDER.get(b) ?? 0)),
    declared: sets.filter((_, i) => i !== winInSet.set),
    winningTile: opened[winInSet.tile],
  };
}
