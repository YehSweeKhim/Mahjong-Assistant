import { cn } from '@/lib/utils';
import { useRef, type CSSProperties } from 'react';
import { ShuffleIcon } from '@/components/display/icons';
import { RED_PACKET } from '@/components/controls/redPacket';
import { Tile } from '@/components/tiles/Tile';
import { reducedMotion } from '@/lib/motion';

/** Where each tile lands after the table is flipped: across, up from the felt's bottom edge, and its tilt */
const HEAP = [
  { id: 'wind-east', x: -122, y: -6, tilt: -24 },
  { id: 'circle-5', x: -74, y: -34, tilt: 38 },
  { id: 'dragon-green', x: -36, y: 2, tilt: -8 },
  { id: undefined, x: 4, y: -44, tilt: 76 }, // one face down
  { id: 'dragon-red', x: 34, y: -4, tilt: 15 },
  { id: 'bamboo-1', x: 82, y: -30, tilt: -52 },
  { id: 'animal-cat', x: 122, y: 0, tilt: 9 }, // the prime suspect
] as const;

const BUTTON = `mt-7 inline-flex h-12 cursor-pointer items-center gap-2.5 rounded-full border-0 px-7 py-0 text-[15px] font-bold ${RED_PACKET} transition-[scale,filter] hover:brightness-110 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-4 focus-visible:outline-ring`;

/**
 * What shows if the app crashes: the table has been flipped. The tiles are thrown up and tumble into a heap, where
 * they go on bobbing. A tap sends one hopping, and starting again sweeps them all up first.
 */
export function CrashScreen({ onReload }: { onReload: () => void }) {
  const felt = useRef<HTMLDivElement>(null);
  const part = (tile: Element, selector: string) => tile.querySelector<HTMLElement>(selector)!;
  const canMove = (el: HTMLElement) => typeof el.animate === 'function' && !reducedMotion();

  const hop = (tile: HTMLElement) => {
    if (!canMove(tile)) return;
    tile.animate(
      // Turns at one steady rate while it rises, slows, and comes back down
      [
        { transform: 'translateY(0) rotateY(0deg)', easing: 'cubic-bezier(0.33, 0.66, 0.66, 1)' },
        { transform: 'translateY(-70px) rotateY(180deg)', easing: 'cubic-bezier(0.33, 0, 0.66, 0.33)' },
        { transform: 'translateY(0) rotateY(360deg)' },
      ],
      { duration: 650 },
    );
  };

  const shuffle = () => {
    const tiles = [...(felt.current?.children ?? [])] as HTMLElement[];
    if (!tiles[0] || !canMove(tiles[0])) return onReload();
    // All drawn into the middle, still turning, and gone
    const sweeps = tiles.flatMap((tile, i) => {
      const timing = { duration: 600, delay: i * 30, easing: 'cubic-bezier(0.45, 0, 0.55, 1)', fill: 'forwards' } as const;
      return [
        tile.animate([{}, { translate: '0px 0px' }], timing),
        part(tile, '.crash-lift').animate([{}, { translate: '0px -50px' }], timing),
        part(tile, '.crash-turn').animate(
          [{}, { rotate: '360deg', scale: '0.7', opacity: 1, offset: 0.75 }, { rotate: '480deg', scale: '0.2', opacity: 0 }],
          timing,
        ),
      ];
    });
    void Promise.all(sweeps.map((sweep) => sweep.finished)).then(onReload);
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-[420px] flex-col items-center justify-center px-6 py-10 text-center" role="alert">
      <div className="crash-felt" ref={felt} aria-hidden="true">
        {HEAP.map(({ id, x, y, tilt }, i) => (
          <span
            className={cn('crash-tile', id === 'animal-cat' && 'crash-cat')}
            style={{ '--x': `${x}px`, '--y': `${y}px`, '--tilt': `${tilt}deg`, '--delay': `${i * 60}ms` } as CSSProperties}
            onClick={(event) => hop(part(event.currentTarget, '.crash-lift'))}
            key={x}
          >
            {/* One element each for across, up and round, so that turning never bends the path */}
            <span className="crash-lift">
              <span className="crash-turn">
                <Tile id={id} />
              </span>
            </span>
          </span>
        ))}
      </div>
      <h1 className="mt-7 font-display text-[28px] leading-[1.15] font-extrabold tracking-[-0.02em]">Oops, someone flipped the table</h1>
      <p className="mt-2.5 text-[15px] leading-[1.5] text-muted-foreground">
        Something broke on our side. Your stakes and house rules are still saved.
      </p>
      <button type="button" className={BUTTON} onClick={shuffle}>
        <ShuffleIcon />
        Shuffle and start again
      </button>
    </div>
  );
}
