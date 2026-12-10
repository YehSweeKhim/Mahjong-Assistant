import { MOTION, target } from '@/lib/motionTargets';
import { cn } from '@/lib/utils';

/** The 胡 seal on a tile's corner: stamped red on the winning tile, faint on another one under the pointer */
export function WinSeal({ winning }: { winning: boolean }) {
  return (
    <span
      className={cn(
        'pointer-events-none absolute top-[-9px] left-[-5px] z-2 inline-flex size-[19px] items-center justify-center rounded-[4px] bg-primary font-zh text-[12px] leading-none font-bold text-cream shadow-[inset_0_0_0_1.5px_rgba(255,244,230,0.55),0_0_0_1.5px_var(--paper-2),0_2px_4px_rgba(158,42,32,0.4)]',
        winning
          ? '[transform:rotate(-8deg)_translateY(-6px)]'
          : '[transform:rotate(-8deg)] bg-subtle-foreground opacity-0 transition-opacity duration-[140ms] group-hover:opacity-60',
      )}
      aria-hidden="true"
      {...(winning ? target(MOTION.winningSeal) : {})}
    >
      胡
    </span>
  );
}
