import { declaredSetTiles, SUIT_NAMES, tileInfo, type DeclaredSet } from '@/rules';

/** What players call each kind of set. The move names take a capital, as everywhere in the app */
const KIND_NAMES = { pong: 'Pong', gang: 'Gang', concealedGang: 'concealed Gang' } as const;

/** A set's name as players say it, e.g. "Chi 3-4-5 Circles", "Pong of East wind", "concealed Gang of 5 Circles". */
export function setName(set: DeclaredSet): string {
  if (set.kind === 'chi') {
    const tiles = declaredSetTiles(set).map(tileInfo);
    const suit = tileInfo(set.tile).suit;
    return `Chi ${tiles.map((t) => t.rank).join('-')} ${SUIT_NAMES[suit as keyof typeof SUIT_NAMES]}`;
  }
  return `${KIND_NAMES[set.kind]} of ${tileInfo(set.tile).name}`;
}
