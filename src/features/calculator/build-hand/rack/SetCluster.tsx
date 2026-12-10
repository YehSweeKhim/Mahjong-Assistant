import { declaredSetTiles, tileInfo, type DeclaredSet, capitalise } from '@/rules';
import { Tile } from '@/components/tiles/Tile';
import { TILE_GLOW, TileButton } from '@/components/tiles/TileButton';
import { shrinkAway } from '@/lib/motion';
import { MOTION, target } from '@/lib/motionTargets';
import { cn } from '@/lib/utils';
import { REMOVE_MARK, TRAY } from './rackStyles';
import { WinSeal } from './WinSeal';
import { setName } from '@/features/calculator/build-hand/setNames';

interface Props {
  set: DeclaredSet;
  flipId: string;
  newest: boolean;
  /** The hand is whole, so a tile can be marked as the winning one */
  complete: boolean;
  /** Which of its tiles has 胡, if one does */
  winningTile?: number;
  onRemoveTile: (tile: number) => void;
  onWinningTile: (tile: number) => void;
}

/**
 * One declared set: a tight cluster on a sunken mat. Its tiles are handled one at a time, as loose ones are: a tap
 * removes a tile, or on a whole hand marks it as the winning tile (not in a Gang, which can't be won with). A
 * concealed Gang sits on a faint jade mat with its two outer tiles face down. A set is three tiles wide, so a
 * Gang's four overlap.
 */
export function SetCluster({ set, flipId, newest, complete, winningTile, onRemoveTile, onWinningTile }: Props) {
  const name = setName(set);
  const concealed = set.kind === 'concealedGang';
  const tiles = declaredSetTiles(set);
  const canWin = complete && (set.kind === 'chi' || set.kind === 'pong');
  return (
    <span
      className={cn(
        'relative col-span-3 flex min-w-0 items-end gap-px px-[3px] py-0',
        TRAY,
        concealed && 'bg-[rgba(31,110,87,0.16)]',
        tiles.length > 3 && 'gap-0 px-1',
      )}
      role="group"
      aria-label={capitalise(name)}
      data-flip-id={flipId}
      {...(newest ? target(MOTION.newestSet) : {})}
    >
      {tiles.map((id, i) => {
        const tile = tileInfo(id).name;
        const remove = (cell: Element | null) => {
          shrinkAway(cell);
          onRemoveTile(i);
        };
        const removeLabel = `Remove ${tile} from ${name}`;
        const isWin = i === winningTile;
        return (
          // Four tiles in the width of three: each a third wide, lapping a ninth over the one before
          <span
            className={cn('group relative block min-w-0', tiles.length > 3 ? 'w-1/3 shrink-0 not-first:-ml-[11.12%]' : 'flex-1')}
            key={i}
          >
            <TileButton
              className={isWin ? TILE_GLOW : undefined}
              aria-label={isWin ? `${tile}, winning tile` : canWin ? `${tile} in ${name}. Make this the winning tile` : removeLabel}
              aria-pressed={canWin ? isWin : undefined}
              title={canWin ? undefined : removeLabel}
              onClick={(event) => (canWin ? onWinningTile(i) : remove(event.currentTarget.parentElement))}
            >
              <Tile id={id} faceDown={concealed && (i === 0 || i === tiles.length - 1)} />
            </TileButton>
            {canWin && <WinSeal winning={isWin} />}
            <button
              type="button"
              className={REMOVE_MARK}
              aria-label={canWin ? removeLabel : undefined}
              // While the tile itself removes, the × is only a hint of that: not a second button to tab to or hear
              aria-hidden={!canWin || undefined}
              tabIndex={canWin ? undefined : -1}
              onClick={(event) => remove(event.currentTarget.parentElement)}
            >
              ×
            </button>
          </span>
        );
      })}
    </span>
  );
}
