import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** A line of advice under a panel's tiles, marked with the same gold dot as the tiles that score for you */
export function Hint({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('flex items-start gap-1.5 text-[12.5px] leading-[1.4] text-muted-foreground', className)}>
      <span className="mt-[5px] size-2 shrink-0 rounded-full bg-gold" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
