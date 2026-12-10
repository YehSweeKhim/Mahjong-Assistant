import { WithZh } from '@/components/display/WithZh';
import { WIND_LABELS, WINDS, type BonusTileId, type TileId } from '@/rules';
import { Tile } from '@/components/tiles/Tile';
import { cn } from '@/lib/utils';
import { GUIDE_TILE } from './guideTileSize';

interface Group {
  label: string;
  tiles: (TileId | BonusTileId)[];
  /** The two outer tiles face down, as a concealed gang is laid */
  faceDownEnds?: boolean;
}

/** Each wind's name with its character, and its tile */
const WIND_TILES = WINDS.map((wind) => [`${WIND_LABELS[wind].name} ${WIND_LABELS[wind].zh}`, `wind-${wind}`] as const);

const three = (tile: TileId): TileId[] => [tile, tile, tile];
const two = (tile: TileId): TileId[] => [tile, tile];
const flowers = (colour: 'red' | 'blue'): BonusTileId[] => [
  `flower-${colour}-1`,
  `flower-${colour}-2`,
  `flower-${colour}-3`,
  `flower-${colour}-4`,
];
const ANIMALS: BonusTileId[] = ['animal-cat', 'animal-rat', 'animal-rooster', 'animal-centipede'];

/**
 * Pictures that show just the tiles a rule is about, by rule id: each group a few tiles with a name under them.
 * Used in How to play, and on a Ways to win card where a whole example hand would bury the point. An empty list
 * means the rule is about how you win, so there are no tiles to point at.
 */
const ILLUSTRATIONS: Record<string, Group[]> = {
  'zi-mo': [],
  'men-qing': [],
  'robbing-the-gang': [
    { label: 'Their Pong 碰', tiles: three('circle-5') },
    { label: 'The 4th tile, which you take', tiles: ['circle-5'] },
  ],
  'seat-flower': WIND_TILES.map(([seat], i) => ({
    label: `${seat}\nthe ${i + 1}s`,
    tiles: [`flower-red-${i + 1}` as BonusTileId, `flower-blue-${i + 1}` as BonusTileId],
  })),
  animal: [
    { label: 'Cat\n猫', tiles: ['animal-cat'] },
    { label: 'Rat\n鼠', tiles: ['animal-rat'] },
    { label: 'Rooster\n鸡', tiles: ['animal-rooster'] },
    { label: 'Centipede\n蜈蚣', tiles: ['animal-centipede'] },
  ],
  'all-animals': [{ label: 'All four together', tiles: ANIMALS }],
  'flower-set': [
    { label: 'All four red', tiles: flowers('red') },
    { label: 'or all four blue', tiles: flowers('blue') },
  ],
  'dragon-pong': [
    { label: 'Red 中', tiles: three('dragon-red') },
    { label: 'or green 發', tiles: three('dragon-green') },
    { label: 'or white 白', tiles: three('dragon-white') },
  ],
  'seat-wind': WIND_TILES.map(([seat, tile]) => ({ label: `If you’re ${seat}`, tiles: three(tile) })),
  'round-wind': WIND_TILES.map(([round, tile]) => ({ label: `${round} round`, tiles: three(tile) })),
  'three-lesser-scholars': [
    { label: 'Pong 碰', tiles: three('dragon-red') },
    { label: 'Pong 碰', tiles: three('dragon-green') },
    { label: 'Pair 对', tiles: two('dragon-white') },
  ],
  'three-great-scholars': [
    { label: 'Pong 碰', tiles: three('dragon-red') },
    { label: 'Pong 碰', tiles: three('dragon-green') },
    { label: 'Pong 碰', tiles: three('dragon-white') },
  ],
  'four-lesser-blessings': [
    ...WIND_TILES.slice(0, 3).map(([, tile]) => ({ label: 'Pong 碰', tiles: three(tile) })),
    { label: 'Pair 对', tiles: two('wind-north') },
  ],
  'four-great-blessings': WIND_TILES.map(([, tile]) => ({ label: 'Pong 碰', tiles: three(tile) })),
  'eight-flowers': [{ label: 'All eight flowers', tiles: [...flowers('red'), ...flowers('blue')] }],
  'robbed-flower': [
    { label: 'Your seven', tiles: [...flowers('red'), ...flowers('blue').slice(0, 3)] },
    { label: 'The 8th, from another player', tiles: ['flower-blue-4'] },
  ],
  goal: [
    { label: 'Chi 吃', tiles: ['bamboo-1', 'bamboo-2', 'bamboo-3'] },
    { label: 'Chi 吃', tiles: ['char-4', 'char-5', 'char-6'] },
    { label: 'Pong 碰', tiles: ['circle-8', 'circle-8', 'circle-8'] },
    { label: 'Pong 碰', tiles: ['dragon-red', 'dragon-red', 'dragon-red'] },
    { label: 'Pair 对', tiles: ['wind-east', 'wind-east'] },
  ],
  'instant-payouts': [
    { label: 'Cat 猫 and rat 鼠', tiles: ['animal-cat', 'animal-rat'] },
    { label: 'Rooster 鸡 and centipede 蜈蚣', tiles: ['animal-rooster', 'animal-centipede'] },
    { label: 'Both flowers of one number', tiles: ['flower-red-2', 'flower-blue-2'] },
    { label: 'All four red flowers (or all four blue)', tiles: ['flower-red-1', 'flower-red-2', 'flower-red-3', 'flower-red-4'] },
  ],
  gangs: [
    { label: 'Gang 杠', tiles: ['circle-5', 'circle-5', 'circle-5', 'circle-5'] },
    { label: 'Concealed Gang 暗杠', tiles: ['circle-5', 'circle-5', 'circle-5', 'circle-5'], faceDownEnds: true },
  ],
};

/** Groups of real tiles, each named underneath, to show what a line of text means */
export function TileKey({ id }: { id: string }) {
  const groups = ILLUSTRATIONS[id];
  if (!groups?.length) return null;
  // One or two tiles are narrower than their names, so left to themselves the gaps follow the words. Four such
  // groups get columns all as wide as the widest needs, and no wider: even spacing, kept close
  const even = groups.length === 4 && groups.every((g) => g.tiles.length <= 2);
  return (
    <span
      className={cn('mt-2.5 mb-1 items-start gap-y-3', even ? 'grid w-fit auto-cols-fr grid-flow-col gap-x-3' : 'flex flex-wrap gap-x-4')}
    >
      {groups.map(({ label, tiles, faceDownEnds }, g) => (
        <span className="flex flex-col items-center gap-1" key={g}>
          <span className="flex gap-px" aria-hidden="true">
            {tiles.map((tile, i) => (
              <span className={GUIDE_TILE} key={i}>
                <Tile id={tile} faceDown={faceDownEnds && (i === 0 || i === tiles.length - 1)} />
              </span>
            ))}
          </span>
          {/* Never wider than a long name needs, so the groups stay close to their tiles */}
          <span className="max-w-[130px] text-center text-[12px] leading-[1.3] font-semibold whitespace-pre-line text-muted-foreground">
            <WithZh>{label}</WithZh>
          </span>
        </span>
      ))}
    </span>
  );
}

/** Whether a rule has its own picture (even an empty one), so its card shouldn't draw a whole example hand */
export const hasTileKey = (id: string) => id in ILLUSTRATIONS;
