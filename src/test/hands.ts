import { DEFAULT_TABLE_SETTINGS, evaluateHand, tilesFromCode, type HouseRules, type MaxTai, type TileId, type Wind } from '@/rules';

/** Tiles from a short code: "123m 456p 789s EEE CC" (see tilesFromCode). */
export const tiles = (code: string): TileId[] => tilesFromCode(code).flat();

/**
 * Evaluate a hand written as a tile code, with the default table. Seat and round default to West,
 * which no test hand pongs, so winds only score where a test says so. The last tile in the code won the
 * hand: put the pair first in an all-pongs hand, or its pair completes the last pong's neighbour and the
 * hand is Hidden Treasure.
 */
export function win(
  code: string,
  winMethod: 'discard' | 'selfDraw' = 'discard',
  maxTai: MaxTai = 5,
  seatWind: Wind = 'west',
  roundWind: Wind = 'west',
  houseRules: Partial<HouseRules> = {},
) {
  const t = tiles(code);
  const result = evaluateHand(
    { tiles: t, winningTile: t.at(-1) as TileId, winMethod, seatWind, roundWind },
    { ...DEFAULT_TABLE_SETTINGS, maxTai, houseRules: { ...DEFAULT_TABLE_SETTINGS.houseRules, ...houseRules } },
  );
  if (result.status === 'incomplete') throw new Error(`"${code}" is not a whole hand`);
  return result;
}
