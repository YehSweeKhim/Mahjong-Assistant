import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** The gold glow of a chosen tile (the winning tile in the rack, a held bonus tile): it stays lifted, even on hover. */
export const TILE_GLOW =
  '-translate-y-1.5 [filter:drop-shadow(0_0_0.5px_var(--gold))_drop-shadow(0_6px_8px_rgba(212,166,63,0.55))] enabled:hover:-translate-y-1.5 enabled:hover:[filter:drop-shadow(0_0_0.5px_var(--gold))_drop-shadow(0_6px_8px_rgba(212,166,63,0.55))]';

/**
 * A button that holds a tile: it lifts on hover, presses in on click, and greys out when it can't be used.
 * Pass the tile as its child. The winning tile in the rack adds its own glow through className.
 */
export function TileButton({ className, ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      data-tilt="sheen"
      className={cn(
        'relative block w-full rounded-[8px] border-0 bg-transparent p-0 [filter:drop-shadow(0_2px_2px_rgba(34,29,26,0.14))] transition-[translate,scale,filter,opacity] duration-[140ms] ease-(--ease)',
        'enabled:hover:-translate-y-[3px] enabled:hover:[filter:drop-shadow(0_6px_6px_rgba(34,29,26,0.2))] enabled:active:translate-y-px enabled:active:scale-[0.97]',
        'disabled:cursor-not-allowed disabled:opacity-30 disabled:[filter:grayscale(0.7)]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid',
        className,
      )}
      {...props}
    />
  );
}
