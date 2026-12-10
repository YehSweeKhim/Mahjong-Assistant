import { useId, useState } from 'react';
import {
  chiStart,
  declaredSetTiles,
  STANDARD_TILES,
  WIND_LABELS,
  type DeclaredSet,
  type Suit,
  type TileId,
  type Wind,
  capitalise,
  SUIT_NAMES,
} from '@/rules';
import { WithZh } from '@/components/display/WithZh';
import { Panel } from '@/components/layout/Panel';
import { Tile } from '@/components/tiles/Tile';
import { TileButton } from '@/components/tiles/TileButton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { canAdd, canDeclare, copiesUsed, MAX_COPIES, type Rack } from './state/rack';
import { Hint } from './Hint';
import { handAdvice } from './handAdvice';
import { setName } from './setNames';

interface Props {
  rack: Rack;
  /** The sets already declared: their tiles count towards the four of a tile */
  sets: DeclaredSet[];
  /** Three of your seat's wind, of the round's, or of any dragon score tai, so those tiles are marked */
  seatWind: Wind;
  roundWind: Wind;
  /** The table plays Men Qing, which claiming a discard loses */
  menQing: boolean;
  /** The table plays Seven Pairs, so five pairs is worth pointing out */
  sevenPairs: boolean;
  /** `source` is the button tapped, which the tile flies from */
  onAdd: (id: TileId, source: HTMLElement) => void;
  onDeclare: (set: DeclaredSet, source: HTMLElement) => void;
}

const ROWS: { suit: Suit; name: string; zh: string }[] = [
  { suit: 'char', name: SUIT_NAMES.char, zh: '萬' },
  { suit: 'circle', name: SUIT_NAMES.circle, zh: '筒' },
  { suit: 'bamboo', name: `${SUIT_NAMES.bamboo}s`, zh: '索' },
  { suit: 'honour', name: 'Winds & dragons', zh: '字' },
];

type Mode = 'tile' | DeclaredSet['kind'];

/** What a tap adds: a tile, or a set. The heading says which. */
/** `short` is what a phone shows where the full name won't fit on the row */
const MODES: { value: Mode; tab: string; short?: string; zh: string; heading: string }[] = [
  { value: 'tile', tab: 'Tile', zh: '牌', heading: 'Add a Tile (牌)' },
  { value: 'chi', tab: 'Chi', zh: '吃', heading: 'Add a Chi (吃)' },
  { value: 'pong', tab: 'Pong', zh: '碰', heading: 'Add a Pong (碰)' },
  { value: 'gang', tab: 'Gang', zh: '杠', heading: 'Add a Gang (杠)' },
  { value: 'concealedGang', tab: 'Concealed Gang', short: 'Hidden', zh: '暗杠', heading: 'Add a Concealed Gang (暗杠)' },
];

/** How many tiles a tap on a tile adds, shown while it is previewed: ×3 for a pong, ×4 for a gang */
const SET_SIZE: Partial<Record<Mode, string>> = {
  pong: '×3',
  gang: '×4',
  concealedGang: '×4',
};

/**
 * Add tiles: one labelled row per suit. In Tile mode a tap adds a tile (a tile greys out once all four are
 * used; a screen reader also hears how many are left); in a set mode it declares a set. Previews replace instructions: a Chi lifts the three tiles it adds,
 * a Pong or Gang shows how many.
 */
export function TilePicker({ rack, sets, seatWind, roundWind, menQing, sevenPairs, onAdd, onDeclare }: Props) {
  const reminderId = useId();
  const keepers = new Set<TileId>([`wind-${seatWind}`, `wind-${roundWind}`, 'dragon-red', 'dragon-green', 'dragon-white']);
  const [mode, setMode] = useState<Mode>('tile');
  const [previewed, setPreviewed] = useState<TileId | null>(null);
  const { heading } = MODES.find((m) => m.value === mode) ?? MODES[0]!;

  const advice = handAdvice(rack.tiles, sets, sevenPairs);
  // A Gang has its own advice; a Chi or Pong claimed costs Men Qing; a concealed Gang claims nothing
  const showing =
    mode === 'gang' ? 'gang' : menQing && (mode === 'chi' || mode === 'pong') ? 'claim' : mode === 'tile' && advice ? 'advice' : 'keep';

  // The tiles a Chi on the previewed tile would add
  const lifted = new Set<TileId>();
  const previewStart = mode === 'chi' && previewed ? chiStart(previewed) : undefined;
  if (previewStart) declaredSetTiles({ kind: 'chi', tile: previewStart }).forEach((id) => lifted.add(id));

  return (
    <Panel
      title={heading}
      className="@container"
      // The tabs have a row to themselves. Sharing the heading's, a longer heading pushed them down and the page jumped
      aside={
        <Tabs className="mt-2 w-full" value={mode} onValueChange={(value) => setMode(value as Mode)}>
          {/* Edge to edge, in line with the rows of tiles under it */}
          <TabsList aria-label="What to add" className="w-full justify-between">
            {MODES.map(({ value, tab, short, zh }) => (
              <TabsTrigger
                key={value}
                value={value}
                className="flex flex-auto items-center justify-center gap-1 px-2.5 py-1.5 text-[13px] max-phone:px-1.5 max-phone:text-[12px]"
              >
                {/* The Chinese first, as each suit row has it. For the eye only, and dropped where there is no room */}
                <span className="zh-level font-zh text-foreground max-[380px]:hidden" lang="zh" aria-hidden="true">
                  {zh}
                </span>
                {short ? (
                  <>
                    <span className="max-tablet:sr-only">{tab}</span>
                    <span className="hidden max-tablet:inline" aria-hidden="true">
                      {short}
                    </span>
                  </>
                ) : (
                  tab
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      }
    >
      {ROWS.map(({ suit, name, zh }) => (
        <div
          className="grid grid-cols-[150px_minmax(0,1fr)] items-center gap-3.5 border-t border-border py-1.5 max-tablet:grid-cols-[minmax(0,1fr)] max-tablet:py-2"
          role="group"
          aria-label={name}
          key={suit}
        >
          <span className="flex items-center gap-2 text-[13px] font-semibold text-muted-foreground max-tablet:hidden" aria-hidden="true">
            <span className="inline-flex size-[26px] items-center justify-center rounded-[8px] bg-muted font-zh text-[14px] text-foreground shadow-[inset_0_0_0_1px_var(--line)]">
              {zh}
            </span>
            {name}
          </span>
          <div
            className={cn(
              // On a phone, inset like the rack's tray, so a ninth of the row is the same width in both
              'hand-sized grid gap-1.5 max-tablet:grid-cols-[repeat(9,minmax(0,1fr))] max-tablet:gap-1 max-tablet:px-2.5',
              suit === 'honour' ? 'grid-cols-[repeat(7,minmax(0,var(--tile)))]' : 'grid-cols-[repeat(9,minmax(0,var(--tile)))]',
            )}
          >
            {STANDARD_TILES.filter((t) => t.suit === suit).map((t) => {
              const used = copiesUsed(rack, t.id, sets);
              const left = MAX_COPIES - used;
              // What a tap here does in this mode, and whether it can
              const start = mode === 'chi' ? chiStart(t.id) : undefined;
              const set: DeclaredSet | undefined =
                mode === 'tile' ? undefined : mode === 'chi' ? start && { kind: 'chi', tile: start } : { kind: mode, tile: t.id };
              const enabled = mode === 'tile' ? canAdd(rack, t.id, sets) : set !== undefined && canDeclare(rack, set, sets);
              const label = set
                ? capitalise(setName(set))
                : mode === 'chi'
                  ? `${t.name}, makes no Chi`
                  : `Add ${t.name}${used > 0 ? `, ${left} left` : ''}`;
              return (
                <TileButton
                  key={t.id}
                  data-lifted={lifted.has(t.id) || undefined}
                  className="data-[lifted=true]:-translate-y-[3px] data-[lifted=true]:[filter:drop-shadow(0_6px_6px_rgba(34,29,26,0.2))]"
                  aria-label={label}
                  aria-describedby={keepers.has(t.id) ? reminderId : undefined}
                  disabled={!enabled}
                  onClick={(event) => (set ? onDeclare(set, event.currentTarget) : onAdd(t.id, event.currentTarget))}
                  onMouseEnter={() => setPreviewed(t.id)}
                  onMouseLeave={() => setPreviewed(null)}
                  onFocus={() => setPreviewed(t.id)}
                  onBlur={() => setPreviewed(null)}
                >
                  <Tile id={t.id} />
                  {keepers.has(t.id) && (
                    // The same gold dot as on the flowers that score for you
                    <span
                      className="absolute top-0.5 left-0.5 size-2 rounded-full bg-gold shadow-[0_0_0_1.5px_var(--paper)]"
                      aria-hidden="true"
                    />
                  )}
                  {enabled && previewed === t.id && SET_SIZE[mode] && (
                    <span
                      className="absolute -top-[7px] -right-[7px] h-[20px] min-w-[20px] rounded-full bg-gold px-1 text-center text-[11px] leading-[20px] font-extrabold text-gold-foreground shadow-[0_0_0_2px_var(--paper)]"
                      aria-hidden="true"
                    >
                      {SET_SIZE[mode]}
                    </span>
                  )}
                </TileButton>
              );
            })}
          </div>
        </div>
      ))}
      {/* One line of advice, whichever fits what is being done: what the dot means, the hand you are close to, or
          what claiming a tile costs. All are laid out one on top of another, so changing between them never moves
          what is below */}
      <div className="-mb-2 grid border-t border-border pt-3 *:[grid-area:1/1]">
        <Hint className={cn(showing !== 'keep' && 'invisible')}>
          <span id={reminderId}>
            <WithZh>{keepReminder(seatWind, roundWind)}</WithZh>
          </span>
        </Hint>
        {advice && <Hint className={cn(showing !== 'advice' && 'invisible')}>{advice}</Hint>}
        {menQing && (
          <Hint className={cn(showing !== 'claim' && 'invisible')}>
            <WithZh>Claiming a discard for this loses your Men Qing (门清) bonus of 1 tai</WithZh>
          </Hint>
        )}
        <Hint className={cn(showing !== 'gang' && 'invisible')}>
          <WithZh>
            {menQing
              ? 'Drew all four yourself? Use Concealed Gang: it pays double and keeps Men Qing (门清)'
              : 'Drew all four yourself? Use Concealed Gang: it pays double'}
          </WithZh>
        </Hint>
      </div>
    </Panel>
  );
}

/** What the marked tiles are worth in threes. Your seat's wind counts twice when it is the round's too */
function keepReminder(seatWind: Wind, roundWind: Wind): string {
  const wind = (w: Wind) => `${WIND_LABELS[w].name} ${WIND_LABELS[w].zh}`;
  return seatWind === roundWind
    ? `Marked tiles score if you get three: ${wind(seatWind)} gives 2 tai, a dragon 1 tai`
    : `Marked tiles score if you get three: 1 tai for ${wind(seatWind)} (your seat), ${wind(roundWind)} (the round) or a dragon`;
}
