// The geometry of the Compass: North at the top, East right, South bottom, West left. Angles are degrees
// clockwise from the top.

import type { Wind } from '@/rules';

export const BEARING: Record<Wind, number> = { north: 0, east: 90, south: 180, west: 270 };
const CLOCKWISE: readonly Wind[] = ['north', 'east', 'south', 'west'];

/** The angle of a point from the dial's centre (dx right, dy down). */
export const angleFrom = (dx: number, dy: number) => ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;

/** The seat an angle points at. Any angle: it may have gone round more than once. */
export const nearestWind = (degrees: number): Wind => CLOCKWISE[(((Math.round(degrees / 90) % 4) + 4) % 4) as 0 | 1 | 2 | 3] as Wind;

/** The needle's new angle from `current` to `target` degrees, going the shortest way round (it may pass 360 or go below 0). */
export const turnToward = (current: number, target: number) => current + (((((target - current) % 360) + 540) % 360) - 180);

export const turnTo = (current: number, wind: Wind) => turnToward(current, BEARING[wind]);
