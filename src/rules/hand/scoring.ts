// Scoring a reading: the tai lines a hand earns. Singapore's everyday hands, the big hands, and what the
// way of winning adds (Zi Mo, Men Qing, Robbing the Gang).

import type { WinMethod } from '@/rules/settlement';
import { tileInfo, WIND_LABELS, WINDS, type TileId, type Wind } from '@/rules/tiles';
import type { Reading } from './readings';

export interface TaiLine {
  /** The hand's name in Title Case, e.g. "Dragon Pong (中)" */
  name: string;
  tai: number;
  /** Links the line to its Guide entry */
  ruleId: string;
  /** A big hand that is worth the whole hand: nothing else is added to it */
  limit?: true;
}

/** What a reading is scored against besides its tiles */
export interface ScoringContext {
  winMethod: WinMethod;
  /** The tile that completed the hand, which decides the wait. Unknown: the wait is not judged */
  winningTile?: TileId;
  /** How many bonus tiles the player holds: any one makes a ping hu smelly */
  bonusTileCount: number;
  /** The table allows a round-wind pair in a ping hu */
  windPairPingHu: boolean;
  /** The player's seat, set on the Compass */
  seatWind: Wind;
  /** The prevailing wind of the round, set on the Compass's centre coin */
  roundWind: Wind;
  /** The table's Max tai, which the hands that score "the limit" are worth */
  maxTai: number;
  /** Men Qing +1 tai is on: a self-drawn win with no discard taken */
  menQing: boolean;
  /** The winning tile was a gang being added to a pong, which another player robbed */
  robbedGang: boolean;
}

const DRAGON_NAMES: Partial<Record<TileId, string>> = { 'dragon-red': '中', 'dragon-green': '發', 'dragon-white': '白' };

const isDragon = (id: TileId) => id in DRAGON_NAMES;
const isTerminal = (id: TileId) => {
  const { suit, rank } = tileInfo(id);
  return suit !== 'honour' && (rank === 1 || rank === 9);
};

/** Half Colour (one suit and honours) 2 tai, or Full Colour (one suit only) 4 tai. */
export function colourLine(tiles: TileId[]): TaiLine | undefined {
  const suits = new Set(tiles.map((t) => tileInfo(t).suit).filter((suit) => suit !== 'honour'));
  if (suits.size !== 1) return undefined;
  const hasHonours = tiles.some((t) => tileInfo(t).suit === 'honour');
  return hasHonours ? { name: 'Half Colour', tai: 2, ruleId: 'half-colour' } : { name: 'Full Colour', tai: 4, ruleId: 'full-colour' };
}

/** What the way of winning adds: Zi Mo, Men Qing, Robbing the Gang. `exposed`: a declared set took a discard. */
export function winContextLines({ winMethod, menQing, robbedGang }: ScoringContext, exposed: boolean): TaiLine[] {
  const lines: TaiLine[] = [];
  if (winMethod === 'selfDraw') lines.push({ name: 'Zi Mo (自摸)', tai: 1, ruleId: 'zi-mo' });
  // Men Qing: a self-drawn win without taking a discard all hand, on top of Zi Mo. A concealed gang is all drawn yourself
  if (winMethod === 'selfDraw' && menQing && !exposed) lines.push({ name: 'Men Qing (门清)', tai: 1, ruleId: 'men-qing' });
  if (winMethod === 'discard' && robbedGang) lines.push({ name: 'Robbing the Gang (抢杠)', tai: 1, ruleId: 'robbing-the-gang' });
  return lines;
}

const isGang = (set: Reading['sets'][number]) => set.declared === 'gang' || set.declared === 'concealedGang';
/** A pong nobody claimed a discard for: one in the hand, or a concealed gang */
const isConcealedPong = (set: Reading['sets'][number]) => set.kind === 'pong' && (!set.declared || set.declared === 'concealedGang');

/**
 * The hands worth the table's Max tai: Eighteen Arhats (four gangs), All Honours, and Hidden Treasure (four
 * concealed pongs; on a discard the winning tile must make the pair, or the last pong was claimed).
 */
function maxTaiHand(reading: Reading, tiles: TileId[], { maxTai, winMethod, winningTile }: ScoringContext): TaiLine | undefined {
  const limit = (name: string, ruleId: string): TaiLine => ({ name, tai: maxTai, ruleId, limit: true });
  if (reading.sets.filter(isGang).length === 4) return limit('Eighteen Arhats', 'eighteen-arhats');
  if (tiles.every((t) => tileInfo(t).suit === 'honour')) return limit('All Honours', 'all-honours');
  const hidden =
    reading.sets.filter(isConcealedPong).length === 4 &&
    (winMethod === 'selfDraw' || (winningTile !== undefined && winningTile === reading.pair));
  if (hidden) return limit('Hidden Treasure', 'hidden-treasure');
  return undefined;
}

/**
 * The tai lines for one reading. Patterns add up (singaporemahjong.com: "Fan value add together"),
 * except where one hand already includes another: Three Lesser Scholars (2 tai net), Three Great
 * Scholars (5 tai), Four Lesser Blessings (2 tai net) and Four Great Blessings (5 tai) replace their
 * pongs, and the hands worth the Max tai stand alone.
 */
export function scoreReading(reading: Reading, context: ScoringContext): TaiLine[] {
  const { seatWind, roundWind } = context;
  const lines: TaiLine[] = [];
  const tiles = [reading.pair, ...reading.sets.flatMap((s) => s.tiles)];
  const limitHand = maxTaiHand(reading, tiles, context);
  if (limitHand) return [limitHand];
  const dragonPongs = reading.sets.filter((s) => s.kind === 'pong' && isDragon(s.tiles[0])).map((s) => s.tiles[0]);

  if (dragonPongs.length === 3) {
    lines.push({ name: 'Three Great Scholars', tai: 5, ruleId: 'three-great-scholars' });
  } else if (dragonPongs.length === 2 && isDragon(reading.pair)) {
    lines.push({ name: 'Three Lesser Scholars', tai: 2, ruleId: 'three-lesser-scholars' });
  } else {
    for (const id of dragonPongs) lines.push({ name: `Dragon Pong (${DRAGON_NAMES[id]})`, tai: 1, ruleId: 'dragon-pong' });
  }

  // A pong of your seat wind and a pong of the round wind each score; the same wind can score both
  const ponged = new Set(reading.sets.filter((s) => s.kind === 'pong').map((s) => s.tiles[0]));
  const windPongs = WINDS.filter((wind) => ponged.has(`wind-${wind}`));
  const pairIsWind = WINDS.some((wind) => reading.pair === `wind-${wind}`);
  const greatBlessings = windPongs.length === 4;
  if (greatBlessings) {
    lines.push({ name: 'Four Great Blessings', tai: 5, ruleId: 'four-great-blessings' });
  } else if (windPongs.length === 3 && pairIsWind) {
    lines.push({ name: 'Four Lesser Blessings', tai: 2, ruleId: 'four-lesser-blessings' });
  } else {
    if (ponged.has(`wind-${seatWind}`)) lines.push({ name: `Seat Wind (${WIND_LABELS[seatWind].zh})`, tai: 1, ruleId: 'seat-wind' });
    if (ponged.has(`wind-${roundWind}`)) lines.push({ name: `Round Wind (${WIND_LABELS[roundWind].zh})`, tai: 1, ruleId: 'round-wind' });
  }

  if (!greatBlessings && reading.sets.every((s) => s.kind === 'pong'))
    lines.push({ name: 'Pongpong Hu (对对胡)', tai: 2, ruleId: 'pongpong-hu' });

  const colour = colourLine(tiles);
  if (colour) lines.push(colour);

  const suits = new Set(tiles.map((t) => tileInfo(t).suit).filter((suit) => suit !== 'honour'));
  const hasHonours = tiles.some((t) => tileInfo(t).suit === 'honour');
  // All honours is its own big hand, so these need at least one 1 or 9
  if (suits.size > 0 && tiles.every((t) => isTerminal(t) || tileInfo(t).suit === 'honour')) {
    lines.push(
      hasHonours ? { name: "Half 1's & 9's", tai: 2, ruleId: 'half-terminals' } : { name: "1's & 9's", tai: 4, ruleId: 'terminals' },
    );
  }

  lines.push(...pingHuVerdict(reading, context).lines);

  // A chi, a pong or an exposed gang took a discard; a concealed gang did not
  const exposed = reading.sets.some((s) => s.declared !== undefined && s.declared !== 'concealedGang');
  lines.push(...winContextLines(context, exposed));
  return lines;
}

/** How a winning tile completed its set, which decides whether the wait is two-sided */
type Wait = 'twoSided' | 'edge' | 'middle' | 'pair';

/** Every way the winning tile can have completed a concealed set of this reading. */
function waitsFor(reading: Reading, winningTile: TileId): Wait[] {
  const waits: Wait[] = [];
  for (const { kind, tiles, declared } of reading.sets) {
    if (kind !== 'chi' || declared) continue;
    const [low, middle, high] = tiles;
    if (winningTile === middle) waits.push('middle');
    // 1-2 waiting for the 3, or 8-9 waiting for the 7, can only be completed one way
    else if (winningTile === low) waits.push(tileInfo(high).rank === 9 ? 'edge' : 'twoSided');
    else if (winningTile === high) waits.push(tileInfo(low).rank === 1 ? 'edge' : 'twoSided');
  }
  if (reading.pair === winningTile) waits.push('pair');
  return waits;
}

const WAIT_NAMES: Record<Exclude<Wait, 'twoSided'>, string> = { edge: 'an edge wait', middle: 'a middle wait', pair: 'a pair wait' };

/** A one-line remark on how a hand scored, and the rule it is about (its Guide entry) */
export interface Note {
  text: string;
  ruleId: string;
}

interface PingHuVerdict {
  lines: TaiLine[];
  /** Why a hand of four chis and a pair is not ping hu, or why it is a smelly one */
  notes: Note[];
}

/**
 * Ping Hu: four chis and a pair is 4 tai with no bonus tiles, or Smelly Ping Hu at 1 tai with any. The pair
 * can't be your seat wind or a dragon (a round-wind pair only when the table allows it), and a discard win
 * needs a two-sided wait; a self-draw may be any wait.
 */
export function pingHuVerdict(
  reading: Reading,
  { winMethod, winningTile, seatWind, roundWind, bonusTileCount, windPairPingHu }: ScoringContext,
): PingHuVerdict {
  const none: PingHuVerdict = { lines: [], notes: [] };
  if (reading.sets.length !== 4 || reading.sets.some((s) => s.kind !== 'chi')) return none;
  const refuse = (why: string): PingHuVerdict => ({ lines: [], notes: [{ text: `Not Ping Hu: ${why}`, ruleId: 'ping-hu' }] });

  const { pair } = reading;
  const pairName = tileInfo(pair).name;
  if (pair === `wind-${seatWind}`)
    return refuse(`the pair is your seat wind (${pairName}). The pair of a Ping Hu can't be your seat wind or a dragon.`);
  if (isDragon(pair)) return refuse(`the pair is a dragon (${pairName}). The pair of a Ping Hu can't be your seat wind or a dragon.`);
  if (pair === `wind-${roundWind}` && !windPairPingHu)
    return refuse(`the pair is the round wind (${pairName}). Turn on Wind pair in Ping Hu in Table settings to allow it.`);

  if (winMethod === 'discard' && winningTile) {
    const waits = waitsFor(reading, winningTile);
    // Any one way of reading the winning tile as a two-sided wait is enough; otherwise name the first way it fell short
    const shortfall = waits.find((w): w is Exclude<Wait, 'twoSided'> => w !== 'twoSided');
    if (shortfall && !waits.includes('twoSided')) {
      return refuse(
        `won on a discard, and ${tileInfo(winningTile).name} completes ${WAIT_NAMES[shortfall]}. Ping Hu needs a two-sided wait.`,
      );
    }
  }

  if (bonusTileCount > 0) {
    return {
      lines: [{ name: 'Smelly Ping Hu (臭平胡)', tai: 1, ruleId: 'smelly-ping-hu' }],
      notes: [
        { text: 'Smelly Ping Hu: 1 tai, because you hold bonus tiles. Without them this is Ping Hu, 4 tai.', ruleId: 'smelly-ping-hu' },
      ],
    };
  }
  return { lines: [{ name: 'Ping Hu (平胡)', tai: 4, ruleId: 'ping-hu' }], notes: [] };
}

export const totalTai = (lines: TaiLine[]) => lines.reduce((sum, l) => sum + l.tai, 0);
