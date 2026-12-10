import { MOTION, target } from '@/lib/motionTargets';
import { useRef, type ReactNode } from 'react';
import { tileInfo, WIND_LABELS, type DeclaredSet, type Wind } from '@/rules';
import { ClearIcon, FoldIcon, UndoIcon } from '@/components/display/icons';
import { Tile } from '@/components/tiles/Tile';
import { REMOVE_MARK, TRAY } from './rackStyles';
import { SetCluster } from './SetCluster';
import { WinSeal } from './WinSeal';
import type { Groups } from '@/features/calculator/build-hand/state/arrangement';
import { handCapacity, type Rack } from '@/features/calculator/build-hand/state/rack';
import { IconButton } from '@/components/controls/IconButton';
import { Panel } from '@/components/layout/Panel';
import { TILE_GLOW, TileButton } from '@/components/tiles/TileButton';
import { shrinkAway, slideAround } from '@/lib/motion';
import { cn } from '@/lib/utils';

interface Props {
  rack: Rack;
  /** A winning hand's sets and pair, as rack positions: the tiles are shown in these groups, each underlined */
  groups?: Groups;
  /** The sets declared, shown as clusters after the concealed tiles */
  sets: DeclaredSet[];
  canUndo: boolean;
  /** There is something to clear: tiles in the rack, sets, or flowers and animals held */
  canClear: boolean;
  /** The Compass: the winds this hand is scored with */
  compass: ReactNode;
  /** On a phone the Compass can be folded away once set, giving the tiles the whole width */
  compassFolded: boolean;
  onFoldCompass: (folded: boolean) => void;
  seatWind: Wind;
  roundWind: Wind;
  onSetWinning: (index: number) => void;
  onRemove: (index: number) => void;
  /** 胡 is on a tile of a declared set, so no loose tile has it */
  winInSet?: { set: number; tile: number };
  /** One tile of a declared set, by the set's position and the tile's place in it */
  onRemoveFromSet: (index: number, tile: number) => void;
  onWinInSet: (index: number, tile: number) => void;
  onUndo: () => void;
  onClear: () => void;
}

/** Your hand: the tiles so far in order, the winning tile sealed with 胡, and an empty slot per missing tile. */
export function HandRack({
  rack,
  groups,
  sets,
  canUndo,
  canClear,
  compass,
  compassFolded,
  onFoldCompass,
  seatWind,
  roundWind,
  onSetWinning,
  onRemove,
  winInSet,
  onRemoveFromSet,
  onWinInSet,
  onUndo,
  onClear,
}: Props) {
  const capacity = handCapacity(sets);
  const missing = Math.max(0, capacity - rack.tiles.length);
  // Only a whole hand has a winning tile (胡) to mark and to change; until then the tiles are just tiles
  const complete = missing === 0;
  const showRef = useRef<HTMLButtonElement>(null);
  const hideRef = useRef<HTMLButtonElement>(null);
  const fold = (folded: boolean) => {
    slideAround(() => onFoldCompass(folded));
    // The button tapped is gone, so the keyboard moves to the one that undoes it
    requestAnimationFrame(() => (folded ? showRef : hideRef).current?.focus({ preventScroll: true }));
  };
  const remove = (cell: Element | null, index: number) => {
    shrinkAway(cell);
    onRemove(index);
  };
  /** One concealed tile of the hand, by its position in the rack */
  const tileAt = (index: number) => {
    const id = rack.tiles[index]!;
    // The same tile keeps its element when others are added before it: its key is which copy it is, not where it is
    const copy = rack.tiles.slice(0, index).filter((t) => t === id).length;
    const { name } = tileInfo(id);
    // The newest tile is where an arriving one lands, and becomes the winning tile when it completes the hand
    const newest = index === rack.winIndex;
    const isWin = complete && newest && !winInSet;
    return (
      <span
        className="group relative block"
        key={`${id}-${copy}`}
        data-flip-id={`${id}-${copy}`}
        {...(newest ? target(MOTION.newestTile) : {})}
      >
        {complete ? (
          <>
            <TileButton
              className={isWin ? TILE_GLOW : undefined}
              aria-label={isWin ? `${name}, winning tile` : `${name}. Make this the winning tile`}
              aria-pressed={isWin}
              onClick={() => onSetWinning(index)}
            >
              <Tile id={id} />
            </TileButton>
            <WinSeal winning={isWin} />
          </>
        ) : (
          // Nothing to pick yet, so the whole tile removes itself: the × is too small to be the only way
          <TileButton
            aria-label={`Remove ${name}`}
            title={`Remove ${name}`}
            onClick={(event) => remove(event.currentTarget.parentElement, index)}
          >
            <Tile id={id} />
          </TileButton>
        )}
        <button
          type="button"
          className={REMOVE_MARK}
          aria-label={complete ? `Remove ${name}` : undefined}
          // While the tile itself removes, the × is only a hint of that: not a second button to tab to or hear
          aria-hidden={!complete || undefined}
          tabIndex={complete ? undefined : -1}
          onClick={(event) => remove(event.currentTarget.parentElement, index)}
        >
          ×
        </button>
      </span>
    );
  };
  const setAt = (set: DeclaredSet, index: number) => {
    const copy = sets.slice(0, index).filter((s) => s.kind === set.kind && s.tile === set.tile).length;
    const id = `set-${set.kind}-${set.tile}-${copy}`;
    return (
      <SetCluster
        key={id}
        flipId={id}
        set={set}
        newest={index === sets.length - 1}
        complete={complete}
        winningTile={winInSet?.set === index ? winInSet.tile : undefined}
        onRemoveTile={(tile) => onRemoveFromSet(index, tile)}
        onWinningTile={(tile) => onWinInSet(index, tile)}
      />
    );
  };
  // Empty places inside the groups count towards the tiles still missing; the rest follow the hand
  const gaps = groups?.flat().filter((i) => i === null).length ?? 0;
  const firstGap = groups?.findIndex((group) => group.includes(null)) ?? -1;
  /** An empty place for a tile; the next one to be filled is outlined in red */
  const slot = (next: boolean, key: string) => (
    <span
      className={cn(
        'block aspect-[7/10] rounded-[8px] border-[1.5px] border-dashed',
        next ? 'border-primary bg-[rgba(194,59,46,0.06)]' : 'border-[rgba(34,29,26,0.18)] bg-[rgba(255,255,255,0.45)]',
      )}
      key={key}
      data-empty-slot
      aria-hidden="true"
    />
  );
  /** A set or the pair read from the loose tiles, on a tray like a declared Chi or Pong. One alone needs none */
  const groupAt = (group: (number | null)[], g: number) => {
    const cells = group.map((index, at) =>
      index === null ? slot(g === firstGap && at === group.indexOf(null), `gap-${g}-${at}`) : tileAt(index),
    );
    if (group.length === 1) return cells[0];
    return (
      <span
        key={`group-${g}`}
        className={cn(
          'grid min-w-0 items-end gap-px py-0',
          TRAY,
          group.length === 3 ? 'col-span-3 grid-cols-3 px-[3px]' : 'col-span-2 grid-cols-2 px-[1.5px]',
        )}
        data-set-group={g}
      >
        {cells}
      </span>
    );
  };
  // A whole hand's groups need eight to a phone's row; a row of loose tiles has seven
  const grouped = groups !== undefined && groups.flat().length >= capacity;
  return (
    <Panel
      title="Your hand"
      // The Compass comes before the tiles, since the winds are set before a hand is scored: it sits to their left.
      // On a phone it is smaller, and the hand wraps into two rows of seven beside it, until it is folded away
      className="grid grid-cols-[auto_minmax(0,1fr)] content-start items-center gap-x-3 max-tablet:gap-x-1.5 [&>:first-child]:col-span-2"
      aside={
        <>
          <span
            className="text-[14px] text-subtle-foreground tabular-nums [&>strong]:font-extrabold [&>strong]:text-foreground"
            role="status"
            aria-label={`${rack.tiles.length} of ${capacity} tiles`}
          >
            <strong className="pill-pop" key={rack.tiles.length}>
              {rack.tiles.length}
            </strong>{' '}
            / {capacity}
          </span>
          {compassFolded && (
            // Where the Compass was: the winds it is set to (yours, then the round's), and a word saying what a tap does
            <button
              ref={showRef}
              type="button"
              className="hidden h-9 items-center gap-1.5 rounded-full border border-input bg-card py-0 pr-2.5 pl-1 text-[12.5px] font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid max-tablet:inline-flex"
              aria-label={`Show the compass. Your seat: ${WIND_LABELS[seatWind].name}, round: ${WIND_LABELS[roundWind].name}`}
              aria-expanded={false}
              onClick={() => fold(false)}
            >
              <span className="inline-flex" aria-hidden="true">
                <span className={`seat-coin ${FOLDED_COIN}`} data-seat={seatWind}>
                  {WIND_LABELS[seatWind].zh}
                </span>
                <span className={`round-pill-coin -ml-1.5 ${FOLDED_COIN}`}>{WIND_LABELS[roundWind].zh}</span>
              </span>
              Show
            </button>
          )}
          <span className="ml-auto inline-flex gap-1 max-tablet:gap-2 max-tablet:[&>button]:bg-muted">
            <IconButton label="Undo" disabled={!canUndo} onClick={onUndo}>
              <UndoIcon />
            </IconButton>
            <IconButton label="Clear hand" variant="destructive" disabled={!canClear} onClick={onClear}>
              <ClearIcon />
            </IconButton>
          </span>
        </>
      }
    >
      <div className={cn('flex flex-col items-center gap-1', compassFolded && 'max-tablet:hidden')} {...target(MOTION.compass)}>
        {compass}
        {/* Right under what it hides, with a word as well as the arrow, so there is no guessing */}
        <button
          ref={hideRef}
          type="button"
          className="hidden h-7 items-center gap-0.5 rounded-full border border-input bg-card py-0 pr-3 pl-1.5 text-[12px] font-bold text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid max-tablet:inline-flex"
          aria-label="Hide the compass"
          aria-expanded={true}
          onClick={() => fold(true)}
        >
          <FoldIcon open />
          Hide
        </button>
      </div>
      <div
        className={cn(
          'min-w-0 rounded-card bg-[linear-gradient(180deg,var(--rack-top)_0%,var(--rack-bottom)_100%)] px-2.5 pt-4 pb-3.5 shadow-[inset_0_1px_2px_rgba(34,29,26,0.06),inset_0_-6px_0_var(--rack-edge)] max-tablet:px-2 max-tablet:pb-3.5',
          compassFolded && 'max-tablet:col-span-2 max-tablet:px-2.5',
        )}
      >
        <div
          className={cn(
            // Dense: where a set doesn't fit the end of a row and wraps, the tiles after it fill the space it left
            'grid grid-flow-row-dense grid-cols-[repeat(14,minmax(0,1fr))] items-end gap-1 max-tablet:gap-x-1 max-tablet:gap-y-3',
            // Folded, the rack is as wide as Add tiles, so it takes nine to a row like it
            // In sets, a row of seven can't be filled (3 + 3), so it takes eight: two sets and the pair
            compassFolded
              ? 'max-tablet:grid-cols-[repeat(9,minmax(0,1fr))]'
              : grouped
                ? 'max-tablet:grid-cols-[repeat(8,minmax(0,1fr))]'
                : 'max-tablet:grid-cols-[repeat(7,minmax(0,1fr))]',
          )}
        >
          {/* Declared sets are in the same grid, each in the room of the three slots it takes from the hand, so
              adding one moves nothing else on the page */}
          {sets.map(setAt)}
          {groups ? groups.map(groupAt) : rack.tiles.map((_, index) => tileAt(index))}
          {Array.from({ length: Math.max(0, missing - gaps) }, (_, i) => slot(gaps === 0 && i === 0, `slot-${i}`))}
        </div>
      </div>
    </Panel>
  );
}

const FOLDED_COIN = 'inline-flex size-6 items-center justify-center rounded-full font-zh text-[12px] leading-none font-bold';
