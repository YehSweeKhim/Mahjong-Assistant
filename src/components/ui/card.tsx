import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * shadcn/ui's Card, styled as this app's panel: ivory surface, large radius and soft shadow, with
 * tighter padding on phones. Only the pieces the app uses are kept; add CardHeader, CardContent and the
 * rest back with `npx shadcn@latest add card --overwrite` if a screen needs them.
 */
function Card({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card"
      className={cn(
        'flex flex-col rounded-panel bg-card p-5 text-card-foreground shadow-surface max-tablet:rounded-[20px] max-tablet:px-3.5 max-tablet:py-4',
        className,
      )}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<'h2'>) {
  return (
    <h2
      data-slot="card-title"
      className={cn('font-display text-[19px] leading-[1.2] font-bold tracking-[-0.015em]', className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<'p'>) {
  return <p data-slot="card-description" className={cn('text-[13.5px] text-muted-foreground', className)} {...props} />;
}

export { Card, CardTitle, CardDescription };
