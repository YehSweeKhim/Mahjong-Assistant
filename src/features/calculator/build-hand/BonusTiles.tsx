import { WINDS, BONUS_TILES, bonusTileInfo, scoresForSeat, type BonusTileId, type Wind } from '@/rules';
import { WithZh } from '@/components/display/WithZh';
import { Hint } from './Hint';
import { Panel } from '@/components/layout/Panel';
import { SwitchRow } from '@/components/controls/SwitchRow';
import { Tile } from '@/components/tiles/Tile';
import { TILE_GLOW, TileButton } from '@/components/tiles/TileButton';
import { cn } from '@/lib/utils';
import type { BonusState } from './state/history';

interface Props {
  bonus: BonusState;
  seatWind: Wind;
  /** The table plays An Yao 2×, so say whether the bonus tiles were held in the starting tiles */
  anYao: boolean;
  /** The sets so far look like Ping Hu, which any flower or animal spoils */
  chasingPingHu: boolean;
  /** `source` is the button tapped, where an instant payout's coins start */
  onToggle: (id: BonusTileId, source: HTMLElement) => void;
  onHeldAtStartChange: (on: boolean) => void;
  onRobbedFlowerChange: (on: boolean) => void;
}

/**
 * Flowers & animals: the 12 bonus tiles, tapped to hold. A gold dot marks the ones that score for your seat;
 * a held tile lifts with a gold glow and a check. Two switches appear only when they matter.
 */
export function BonusTiles({ bonus, seatWind, anYao, chasingPingHu, onToggle, onHeldAtStartChange, onRobbedFlowerChange }: Props) {
  const flowers = bonus.tiles.filter((id) => bonusTileInfo(id).kind === 'flower').length;
  return (
    <Panel
      title="Flowers & animals"
      className="@container"
      aside={
        <span className="ml-auto inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
          <span className="size-2 rounded-full bg-gold" aria-hidden="true" />
          Scores for you
        </span>
      }
    >
      {/* Each tile is the width of one in Your hand and Add tiles (a ninth of the row on a phone); twelve tiles wrap onto a second row there */}
      <div className="hand-sized flex flex-wrap gap-x-2.5 gap-y-1.5 pt-1 max-tablet:gap-x-1 max-tablet:gap-y-3 max-tablet:px-2.5">
        {BONUS_TILES.map(({ id, name, kind, zh }) => {
          const held = bonus.tiles.includes(id);
          const scores = scoresForSeat(id, seatWind);
          return (
            <div key={id} className="flex w-(--tile) flex-col items-center gap-1 max-tablet:w-[calc((100%-32px)/9)]">
              <TileButton
                className={cn(held && TILE_GLOW)}
                aria-pressed={held}
                aria-label={`${kind === 'flower' ? `${name} flower` : name}${scores ? ', scores for you' : ''}`}
                onClick={(event) => {
                  onToggle(id, event.currentTarget);
                }}
              >
                <Tile id={id} />
                {scores && (
                  <span
                    className="absolute top-0.5 left-0.5 size-2 rounded-full bg-gold shadow-[0_0_0_1.5px_var(--paper)]"
                    aria-hidden="true"
                  />
                )}
                {held && (
                  <span
                    className="absolute -top-[5px] -right-[5px] inline-flex size-[18px] items-center justify-center rounded-full bg-gold text-[11px] leading-none font-extrabold text-gold-foreground shadow-[0_0_0_2px_var(--paper)]"
                    aria-hidden="true"
                  >
                    ✓
                  </span>
                )}
              </TileButton>
              {zh && (
                // The animal art has no words on it, so each animal is named in English and Chinese
                <span
                  className="text-center text-[9.5px] leading-[1.15] font-semibold text-muted-foreground max-tablet:text-[8.5px]"
                  aria-hidden="true"
                >
                  {name}
                  <span className="block text-[10.5px] font-medium">{zh}</span>
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-col gap-1.5">
        <Hint>
          Paid instantly: both your flowers (the {WINDS.indexOf(seatWind) + 1}s), four flowers of one colour, cat with rat, or rooster with
          centipede
        </Hint>
        {chasingPingHu && bonus.tiles.length > 0 && (
          <Hint>
            <WithZh>Any flower or animal drops Ping Hu (平胡) from 4 tai to 1</WithZh>
          </Hint>
        )}
      </div>
      {anYao && bonus.tiles.length > 0 && (
        <SwitchRow
          label="Held in my starting tiles (An Yao 暗咬 2×)"
          description="Did you start the hand with these? Switch on and they pay you double"
          checked={bonus.heldAtStart}
          onChange={onHeldAtStartChange}
        />
      )}
      {flowers === 7 && (
        <SwitchRow
          label="I robbed the 8th flower"
          description="Got 7 flowers and took the 8th from someone else? You win instantly"
          checked={bonus.robbedFlower}
          onChange={onRobbedFlowerChange}
        />
      )}
    </Panel>
  );
}
