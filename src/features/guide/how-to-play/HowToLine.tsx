import { WithZh } from '@/components/display/WithZh';
import { useEffect, useRef } from 'react';
import type { GuideEntry } from '@/rules';
import { glideTo } from '@/lib/motion';
import { GoButton, type Action } from '@/components/controls/GoButton';
import { TileKey } from '@/features/guide/pictures/TileKey';

/** One thing to know, always in view. A See rule link can land on it, which marks it. */
export function HowToLine({ entry, highlighted, action }: { entry: GuideEntry; highlighted: boolean; action?: Action }) {
  const row = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (highlighted && row.current) glideTo(row.current);
  }, [highlighted]);
  return (
    <li
      ref={row}
      data-rule-id={entry.ruleId}
      data-highlighted={highlighted || undefined}
      className="scroll-mt-20 list-none rounded-card data-[highlighted=true]:bg-primary/8 data-[highlighted=true]:p-3 data-[highlighted=true]:ring-2 data-[highlighted=true]:ring-primary"
    >
      {/* The way there sits right after the heading it belongs to, where it doesn't break up the reading */}
      <span className="mb-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <strong className="font-bold">{entry.name}</strong>
        {action && <GoButton {...action} />}
      </span>
      <span className="text-muted-foreground">
        <WithZh>{entry.summary}</WithZh>
      </span>
      <TileKey id={entry.ruleId} />
    </li>
  );
}
