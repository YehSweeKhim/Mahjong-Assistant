import type { InstantPayout } from '@/rules';
import { WithZh } from '@/components/display/WithZh';
import { instantName, instantPayerNote } from './instantCopy';
import { formatMoney } from '@/lib/money';

/**
 * The Instant Payouts earned so far, under whatever the card is still waiting for. On a phone the card sits above
 * the hand, so growing it would push the hand down: there it is a badge in the card's empty corner, just the total,
 * with who pays left for screen readers (and for the receipt, once the hand wins).
 */
export function EarnedPayouts({ instant }: { instant: InstantPayout[] }) {
  const total = formatMoney(instant.reduce((sum, item) => sum + item.totalCents, 0));
  return (
    <div
      className="relative z-1 mt-3.5 rounded-card bg-[rgba(255,244,230,0.12)] px-3.5 py-2.5 text-cream max-tablet:absolute max-tablet:top-3 max-tablet:right-3 max-tablet:mt-0 max-tablet:px-3 max-tablet:py-1.5"
      role="group"
      aria-label={`Instant payouts +${total}`}
    >
      <p className="flex items-baseline justify-between gap-3 text-[14px] font-bold max-tablet:flex-col max-tablet:items-end max-tablet:gap-0 max-tablet:text-[11.5px]">
        <span>Instant payouts</span>
        <strong className="font-display text-[22px] font-extrabold text-gold-soft tabular-nums max-tablet:text-[18px] max-tablet:leading-[1.2]">
          +{total}
        </strong>
      </p>
      <p className="text-[12.5px] opacity-80 max-tablet:sr-only">You keep this even if you don’t win</p>
      <ul className="m-0 mt-1.5 list-none p-0 max-tablet:sr-only">
        {instant.map((item) => {
          const name = instantName(item);
          const amount = `+${formatMoney(item.totalCents)}`;
          return (
            <li
              className="flex items-center justify-between gap-3 py-1.5 [border-top:1px_solid_rgba(255,244,230,0.2)]"
              key={`${item.kind}-${item.numeral ?? item.colour ?? ''}`}
              aria-label={`${name}: ${amount}`}
            >
              <span className="flex min-w-0 flex-col">
                <span className="text-[13.5px] font-bold">
                  <WithZh>{name}</WithZh>
                </span>
                <span className="text-[12px] opacity-75">{instantPayerNote(item)}</span>
              </span>
              <strong className="text-[14.5px] tabular-nums">{amount}</strong>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
