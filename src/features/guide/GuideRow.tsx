import { useEffect, useRef } from 'react';
import type { GuideEntry, GuideExample } from '@/rules';
import { WithZh } from '@/components/display/WithZh';
import { AlertIcon } from '@/components/display/icons';
import { AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { RED_PACKET } from '@/components/controls/redPacket';
import { glideTo } from '@/lib/motion';
import { ExampleTiles } from './pictures/ExampleTiles';
import { MustKnowPicture } from './pictures/MustKnowPicture';
import { hasTileKey, TileKey } from './pictures/TileKey';

const LOAD_BUTTON = `inline-flex h-10 cursor-pointer items-center rounded-full border-0 px-5 py-0 text-[14px] font-bold ${RED_PACKET} transition-[scale,filter] hover:brightness-110 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring`;

interface RowProps {
  entry: GuideEntry;
  highlighted: boolean;
  onToggle: () => void;
  onLoad: (example: GuideExample) => void;
  /** Its house rule is off at this table, so it won't score */
  switchedOff: boolean;
}

/** One way to win: its card, which opens to what to watch out for */
export function GuideRow({ entry, highlighted, onToggle, onLoad, switchedOff }: RowProps) {
  const { ruleId, name, localTerm, badge, houseRule, mustKnow, summary, watchOut, example } = entry;
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Not every environment can scroll (tests have no layout), hence the ?.
    if (highlighted && row.current) glideTo(row.current);
  }, [highlighted]);
  return (
    <AccordionItem
      ref={row}
      value={ruleId}
      data-highlighted={highlighted || undefined}
      // The whole card opens and closes it. Its buttons look after themselves, and selecting text is left alone.
      // The keyboard uses the title's button
      onClick={(event) => {
        if ((event.target as Element).closest('button') || window.getSelection()?.toString()) return;
        onToggle();
      }}
      className="cursor-pointer scroll-mt-20 rounded-panel bg-card px-4 py-3.5 shadow-surface data-[highlighted=true]:ring-2 data-[highlighted=true]:ring-primary max-tablet:px-3.5"
    >
      <AccordionTrigger>
        <span className="inline-flex min-w-[68px] shrink-0 justify-center rounded-full bg-primary/10 px-2.5 py-1 text-[13px] font-extrabold text-destructive tabular-nums">
          {badge}
        </span>
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <span className="font-display text-[17px] font-bold tracking-[-0.01em]">{name}</span>
          {localTerm && <span className="zh-level zh-by-title font-zh text-[14px] text-foreground">{localTerm}</span>}
          {houseRule && (
            <span className="rounded-full border border-gold px-2 py-px text-[11.5px] font-semibold text-note-label">House rule</span>
          )}
        </span>
      </AccordionTrigger>
      {/* What it is, always in view; opening the card is only for the extras */}
      <p className="mt-2 text-[14px] leading-[1.5]">
        <WithZh>{summary}</WithZh>
      </p>
      {switchedOff && (
        // In red and on the closed card, so it is read before anyone counts on the hand or loads it
        <div
          className="mt-2.5 flex items-center gap-2.5 rounded-[10px] bg-primary/8 px-3 py-2.5 text-[13.5px] leading-[1.45] text-destructive shadow-[inset_0_0_0_1.5px_rgba(194,59,46,0.35)]"
          role="note"
        >
          <span className="flex shrink-0">
            <AlertIcon />
          </span>
          <p>
            <strong className="font-extrabold">Off at your table. </strong>
            {name} won’t score until you turn it on in Table settings.
          </p>
        </div>
      )}
      {mustKnow && (
        // Seen before anyone counts on the hand: a gold bar on a faint gold wash, holding the words and the
        // pictures that show what they mean
        <div className="mt-2.5 rounded-r-[10px] bg-note py-2.5 pr-3 pl-2.5 text-[13.5px] leading-[1.45] text-note-foreground [border-left:4px_solid_var(--note-bar)]">
          <div className="flex min-h-6 items-center gap-2.5">
            <span className="flex shrink-0 text-note-icon">
              <AlertIcon />
            </span>
            <p>
              <strong className="font-extrabold">Important: </strong>
              <WithZh>{mustKnow}</WithZh>
            </p>
          </div>
          <MustKnowPicture id={ruleId} />
        </div>
      )}
      {/* Just the tiles the rule is about, where it has them; a whole example hand where the hand is the point */}
      {hasTileKey(ruleId) ? (
        <TileKey id={ruleId} />
      ) : (
        example && (
          // Set apart from the pictures above, so it isn't read as one of them
          <div className={mustKnow ? 'mt-3 border-t border-border pt-3' : 'mt-2.5'}>
            {mustKnow && <p className="mb-1.5 text-[12px] font-bold text-muted-foreground">Example hand</p>}
            <ExampleTiles example={example} />
          </div>
        )
      )}
      <AccordionContent className="pt-3 text-[14px] leading-[1.5]">
        <div className="rounded-card bg-muted p-3 text-[13.5px]">
          <strong className="font-bold">Watch out</strong>
          <p className="mt-0.5 text-muted-foreground">
            <WithZh>{watchOut}</WithZh>
          </p>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 empty:hidden">
          {example && (
            <button type="button" className={LOAD_BUTTON} onClick={() => onLoad(example)}>
              Load in calculator
            </button>
          )}
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}
