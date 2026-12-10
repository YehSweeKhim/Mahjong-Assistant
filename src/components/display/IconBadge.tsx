import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * The round badge an icon sits in beside a card's title, on every page that reads like a document. Quiet on an
 * ordinary card, like the suit chips in Add tiles; `gold` only on a gold one (Tips).
 */
export function IconBadge({ children, gold }: { children: ReactNode; gold?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-full',
        gold ? 'bg-gold text-gold-foreground' : 'bg-muted text-foreground shadow-[inset_0_0_0_1px_var(--line)]',
      )}
    >
      {children}
    </span>
  );
}
