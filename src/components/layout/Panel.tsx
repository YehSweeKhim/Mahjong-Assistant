import { useId, type ReactNode } from 'react';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { WithZh } from '@/components/display/WithZh';
import { IconBadge } from '@/components/display/IconBadge';
import { cn } from '@/lib/utils';

interface Props {
  title: string;
  /** An icon in a badge before the title */
  icon?: ReactNode;
  /** A line of explanation directly under the title */
  hint?: ReactNode;
  /** Shown on the title row, after the title (the hand's count and buttons) */
  aside?: ReactNode;
  className?: string;
  children?: ReactNode;
}

/** A Card with a title that names it for screen readers, and an optional hint. */
export function Panel({ title, icon, hint, aside, className, children }: Props) {
  const titleId = useId();
  const name = (
    <CardTitle id={titleId}>
      <WithZh>{title}</WithZh>
    </CardTitle>
  );
  const heading = icon ? (
    <div className="flex items-center gap-2.5">
      <IconBadge>{icon}</IconBadge>
      {name}
    </div>
  ) : (
    name
  );
  return (
    <Card role="region" aria-labelledby={titleId} className={className}>
      {aside ? (
        // Wraps where a narrow screen can't fit the title and the buttons on one line
        <div className="mb-3 flex flex-wrap items-center gap-x-2.5 gap-y-1">
          {heading}
          {aside}
        </div>
      ) : (
        heading
      )}
      {hint && <PanelHint>{hint}</PanelHint>}
      {children}
    </Card>
  );
}

/** Small muted text under a panel's title, or between its parts */
export function PanelHint({ children, className = 'mt-1' }: { children: ReactNode; className?: string }) {
  return <CardDescription className={cn(className)}>{children}</CardDescription>;
}
