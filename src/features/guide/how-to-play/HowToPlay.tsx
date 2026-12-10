import type { GuideEntry } from '@/rules';
import { IconBadge } from '@/components/display/IconBadge';
import { BookIcon, TipIcon } from '@/components/display/icons';
import { cn } from '@/lib/utils';
import type { Action } from '@/components/controls/GoButton';
import { HowToLine } from './HowToLine';
import { HOW_CARD, HOW_TITLE, HOW_TO_PLAY, TIPS } from './howToPlayContent';
import { TileKey } from '@/features/guide/pictures/TileKey';

/** The How to play tab: the rules and the tips, as plain text */
export function HowToPlay({ focusRuleId, actions }: { focusRuleId?: string; actions: Record<string, Action> }) {
  const line = (entry: GuideEntry) => (
    <HowToLine key={entry.ruleId} entry={entry} highlighted={entry.ruleId === focusRuleId} action={actions[entry.ruleId]} />
  );
  return (
    <section aria-label="How to play" className="mt-4 flex flex-col gap-3 text-[14.5px] leading-[1.5]">
      <div className={HOW_CARD}>
        <h2 className={HOW_TITLE}>
          <IconBadge>
            <BookIcon />
          </IconBadge>
          The rules
        </h2>
        <p>
          <strong className="font-bold">Your goal:</strong> make 4 sets and 1 pair, 14 tiles in all. A set is either three in a row from the
          same suit (Chi <span className="zh-level">吃</span>), or three of the same tile (Pong <span className="zh-level">碰</span>).
        </p>
        <TileKey id="goal" />
        <ul className="mt-3 flex flex-col gap-2.5 p-0">{HOW_TO_PLAY.map(line)}</ul>
      </div>
      {/* A card of their own, in gold with a bulb, so they stand out from the rules */}
      <div className={cn(HOW_CARD, 'bg-note-deep shadow-[inset_0_0_0_1.5px_var(--gold)]')}>
        <h2 className={HOW_TITLE}>
          <IconBadge gold>
            <TipIcon />
          </IconBadge>
          Tips
        </h2>
        <ul className="m-0 flex flex-col gap-2.5 p-0">{TIPS.map(line)}</ul>
      </div>
    </section>
  );
}
