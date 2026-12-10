import { declaredSetTiles, tilesFromCode, type GuideExample } from '@/rules';
import { Tile } from '@/components/tiles/Tile';
import { GUIDE_TILE } from './guideTileSize';

/**
 * A Guide example drawn with real tiles: declared sets first (a concealed gang with its outer two tiles face
 * down), then the concealed tiles in their groups, then any flowers and animals held. Each group is a set.
 */
export function ExampleTiles({ example }: { example: GuideExample }) {
  const groups = [
    ...(example.declared ?? []).map((set) => ({
      key: `${set.kind}-${set.tile}`,
      ids: declaredSetTiles(set),
      faceDownEnds: set.kind === 'concealedGang',
    })),
    ...tilesFromCode(example.tiles ?? '').map((ids, i) => ({ key: `tiles-${i}`, ids, faceDownEnds: false })),
    ...(example.bonus?.length ? [{ key: 'bonus', ids: example.bonus, faceDownEnds: false }] : []),
  ];
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1.5" role="group" aria-label="Example tiles">
      {groups.map(({ key, ids, faceDownEnds }) => (
        <span className="inline-flex gap-px" key={key}>
          {ids.map((id, i) => (
            <span className={GUIDE_TILE} key={i}>
              <Tile id={id} faceDown={faceDownEnds && (i === 0 || i === ids.length - 1)} />
            </span>
          ))}
        </span>
      ))}
    </div>
  );
}
