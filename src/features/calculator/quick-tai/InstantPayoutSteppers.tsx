import { maxInstantCount, type InstantCounts, type InstantKind } from '@/rules';
import { BoltIcon } from '@/components/display/icons';
import { Panel } from '@/components/layout/Panel';
import { SettingText } from '@/components/layout/SettingText';
import { Stepper } from '@/components/controls/Stepper';
import { coinsToPayout } from '@/lib/motion';

interface Props {
  counts: InstantCounts;
  /** The kinds to offer, in order (the An Yao counter only while An Yao 2× is on) */
  kinds: readonly InstantKind[];
  onChange: (counts: InstantCounts) => void;
}

/** What each Instant Payout is called and how players recognise it. */
export const INSTANT_COPY: Record<InstantKind, { name: string; hint: string }> = {
  exposedGang: { name: 'Exposed Gang (明杠)', hint: 'You made it with a tile someone threw' },
  concealedGang: { name: 'Concealed Gang (暗杠)', hint: 'You drew all four tiles yourself' },
  bonusPayout: {
    name: 'Animal or flower payout',
    hint: 'You got cat and rat, rooster and centipede, both your flowers, or all four red (or blue) flowers',
  },
  bonusPayoutAtStart: { name: 'Held at the start (An Yao 暗咬)', hint: 'You had them in your very first tiles, so they pay double' },
};

/** Quick tai's bites: one stepper per kind, counted separately from the agreed tai. */
export function InstantPayoutSteppers({ counts, kinds, onChange }: Props) {
  const set = (kind: InstantKind, value: number) => {
    // One more instant payout sends coins up from its row to the total
    if (value > counts[kind]) coinsToPayout(document.querySelector(`[data-instant="${kind}"]`));
    onChange({ ...counts, [kind]: Math.max(0, value) });
  };
  return (
    // The hint shows on a phone too: without it, it is easy to think these add the tai for you
    <Panel
      title="Instant payouts"
      icon={<BoltIcon />}
      hint="You get this money instantly, even if you don’t win. It adds no tai, so count your animals and flowers in Agreed tai too."
    >
      <div className="mt-3">
        {kinds.map((kind) => {
          const { name, hint } = INSTANT_COPY[kind];
          const value = counts[kind];
          return (
            <div
              className="flex items-center justify-between gap-3 border-t border-border py-3 max-tablet:py-1.5 max-tablet:[&>span>span+span]:hidden"
              key={kind}
              data-instant={kind}
            >
              <SettingText label={name} description={hint} />
              <Stepper label={name} value={value} max={maxInstantCount(kind, counts)} onChange={(next) => set(kind, next)} />
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
