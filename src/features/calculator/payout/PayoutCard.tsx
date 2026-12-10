import { MOTION, target } from '@/lib/motionTargets';
import { WithZh } from '@/components/display/WithZh';
import { useId, useState, type ReactNode, type Ref } from 'react';
import { guideEntry, type HandPayout, type Note, type Payer, type Settlement, type TaiLine, totalCollected } from '@/rules';
import { ChevronIcon } from '@/components/display/icons';
import { Switch } from '@/components/ui/switch';
import { LedgerName } from './LedgerName';
import { instantName, instantPayerNote } from './instantCopy';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';

interface Props {
  payout: HandPayout;
  /** The Discard / Self-draw switch, at the top of the card */
  winToggle: ReactNode;
  /** The Robbed a gang tick, beside the headline (a built hand won on a discard) */
  robbedGang?: ReactNode;
  /** Whether the Instant Payouts count towards what the winner collects */
  addInstantToTotal: boolean;
  onAddInstantToTotalChange: (add: boolean) => void;
  /** How a built hand scored, line by line (Quick tai has none) */
  taiLines?: TaiLine[];
  /** One-line notes on the score, e.g. a downgrade to Smelly Ping Hu. Never blocking */
  notes?: Note[];
  /** Open the Guide at the rule behind a tai line or a note */
  onOpenRule: (ruleId: string) => void;
  /** The card's element, so the top bar can tell when it has scrolled out of view */
  cardRef?: Ref<HTMLElement>;
  /** What a built hand is worth before the tai limit, when the limit cut it down */
  uncappedTai?: number;
  receiptOpen: boolean;
  onToggleReceipt: () => void;
}

/** Wording for each settlement rule: the headline, the winner's note, and the note on each payer row. */
const SETTLEMENT_COPY: Record<
  Settlement,
  {
    /** Under the total: how it adds up. `each` is what the first payer pays, `others` what each of the rest do */
    headline: (each: string, others: string) => string;
    winnerNote: (each: string) => string;
    payerNote: Partial<Record<Payer['role'], (p: Payer) => string>>;
  }
> = {
  shooterPay: {
    headline: (each) => `Shooter pays you ${each}`,
    winnerNote: () => 'The player who threw your tile pays it all',
    payerNote: { shooter: () => 'Threw your winning tile', otherPlayers: () => 'Pay nothing' },
  },
  everyonePays: {
    // All three pay, so naming only the shooter's share read as if that were all you got
    headline: (each, others) => `Shooter pays ${each}, the other two ${others} each`,
    winnerNote: () => 'From the shooter and the table',
    payerNote: { shooter: () => 'Threw your winning tile, so pays more', otherPlayers: (p) => `${formatMoney(p.centsEach)} each` },
  },
  selfDraw: {
    headline: (each) => `Each player pays you ${each}`,
    winnerNote: (each) => `${each} from each opponent`,
    payerNote: { eachOpponent: () => 'All three pay the same' },
  },
};

const PAYER_NAMES: Record<Payer['role'], string> = {
  shooter: 'Shooter',
  otherPlayers: 'Other two players',
  eachOpponent: 'Each opponent',
};

const SUB_TITLE = 'text-[14px] font-bold';
/** A quiet text link into the Guide */
const RULE_LINK = 'cursor-pointer border-0 bg-transparent p-0 text-[12.5px] font-semibold text-destructive underline underline-offset-2';
const LEDGER_ROW = 'grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-0.5 border-b border-border py-2.5 last:border-b-0';
const AMOUNT = 'text-[16px] font-extrabold tabular-nums';

/** The red-packet Hand Payout card and its receipt (folds behind a toggle on phones). */
export function PayoutCard({
  payout,
  winToggle,
  robbedGang,
  addInstantToTotal,
  onAddInstantToTotalChange,
  taiLines,
  notes = [],
  uncappedTai,
  receiptOpen,
  onToggleReceipt,
  onOpenRule,
  cardRef,
}: Props) {
  const baseId = useId();
  const [ledgerId, scoredId, instantId] = [`${baseId}-ledger`, `${baseId}-scored`, `${baseId}-instant`];
  const capped = uncappedTai !== undefined && uncappedTai > payout.tai;
  const total = Math.max(1, payout.winnerCollectsCents);
  const copy = SETTLEMENT_COPY[payout.settlement];
  const mainEach = formatMoney(payout.payers[0]?.centsEach ?? 0);
  const hasInstant = payout.instantPayouts.length > 0;
  const collects = totalCollected(payout, addInstantToTotal);
  // Which way the amount moved, so its digits can rise in, or drop in from above when it went down
  const [amount, setAmount] = useState<{ cents: number; direction: 'none' | 'up' | 'down' }>({ cents: collects, direction: 'none' });
  if (amount.cents !== collects) setAmount({ cents: collects, direction: collects > amount.cents ? 'up' : 'down' });
  return (
    <section
      className={cn('payout-col', receiptOpen && 'receipt-open')}
      aria-label="Payout"
      ref={cardRef}
      data-pill-target="payout"
      {...target(MOTION.payout)}
    >
      <div className="payout-card" {...target(MOTION.payoutCard)}>
        <div className="payout-meta">
          {winToggle}
          <span className="tai-chips">
            {capped && <span className="capped-note">capped from {uncappedTai}</span>}
            <span className="tai-chip pill-pop" key={payout.tai}>
              {payout.tai} tai
            </span>
          </span>
        </div>
        <p className="payout-label">You collect</p>
        <p className="payout-amount" data-testid="payout-amount" {...target(MOTION.payoutAmount)}>
          <span className="amount" data-direction={amount.direction} data-cents={collects} key={collects} {...target(MOTION.payoutFigure)}>
            {formatMoney(collects)}
          </span>
        </p>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          {/* How the total adds up, and what else is in it, read together; the switch comes after both */}
          <div>
            <p className="payout-headline">{copy.headline(mainEach, formatMoney(payout.payers[1]?.centsEach ?? 0))}</p>
            {hasInstant && addInstantToTotal && (
              <p className="payout-sub">Includes {formatMoney(payout.instantTotalCents)} in instant payouts</p>
            )}
          </div>
          {robbedGang}
        </div>
        <button type="button" className="receipt-toggle" aria-expanded={receiptOpen} aria-controls={ledgerId} onClick={onToggleReceipt}>
          {receiptOpen ? 'Hide who pays' : 'See who pays'}
          <ChevronIcon />
        </button>
      </div>

      <div className="ledger-card" id={ledgerId} {...target(MOTION.receipt)}>
        <h3 className={cn(SUB_TITLE, 'mb-1.5')}>Who pays</h3>
        <ul className="m-0 list-none p-0">
          <li className={LEDGER_ROW} aria-label={`Winner: +${formatMoney(payout.winnerCollectsCents)}`}>
            <LedgerName name="Winner" note={copy.winnerNote(mainEach)} />
            <strong className={cn(AMOUNT, 'text-success')}>+{formatMoney(payout.winnerCollectsCents)}</strong>
          </li>
          {payout.payers.map((p) => {
            const name = PAYER_NAMES[p.role];
            const share = Math.round((p.centsEach / total) * 100);
            const amount = p.centsEach === 0 ? formatMoney(0) : formatMoney(-p.centsEach);
            return (
              <li key={p.role} className={LEDGER_ROW} aria-label={`${name}: ${amount}`}>
                <LedgerName name={name} note={copy.payerNote[p.role]?.(p) ?? ''} />
                <strong className={cn(AMOUNT, p.centsEach === 0 ? 'text-subtle-foreground' : 'text-destructive')}>{amount}</strong>
                {p.centsEach > 0 && (
                  <span className="col-span-full mt-1.5 block h-1 overflow-hidden rounded-full bg-[rgba(34,29,26,0.06)]" aria-hidden="true">
                    <i
                      className="block h-full rounded-[inherit] bg-primary transition-[width] duration-500 ease-(--ease)"
                      style={{ width: `${share}%` }}
                    />
                  </span>
                )}
              </li>
            );
          })}
        </ul>

        {taiLines && taiLines.length > 0 && (
          <>
            <h3 className={cn(SUB_TITLE, 'mt-3.5 mb-1.5')} id={scoredId}>
              How you scored {uncappedTai ?? payout.tai} tai
            </h3>
            <ul className="m-0 mt-1.5 list-none p-0" aria-labelledby={scoredId}>
              {taiLines.map((line, i) => (
                <li className="flex justify-between gap-2.5 border-t border-border py-2 text-[14px]" key={`${line.ruleId}-${i}`}>
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span>
                      <WithZh>{line.name}</WithZh>
                    </span>
                    <button type="button" className={RULE_LINK} aria-label={`Why? ${line.name}`} onClick={() => onOpenRule(line.ruleId)}>
                      Why?
                    </button>
                  </span>
                  <strong className="tabular-nums">+{line.tai} tai</strong>
                </li>
              ))}
            </ul>
          </>
        )}

        {notes.map(({ text, ruleId }) => (
          <p className="mt-2 text-[12.5px] leading-[1.4] text-muted-foreground" key={text}>
            <WithZh>{text}</WithZh>{' '}
            <button
              type="button"
              className={RULE_LINK}
              aria-label={`See rule: ${guideEntry(ruleId)?.name ?? ruleId}`}
              onClick={() => onOpenRule(ruleId)}
            >
              See rule
            </button>
          </p>
        ))}

        {hasInstant && (
          <div className="mt-3.5 rounded-card bg-muted px-3.5 py-3" role="group" aria-labelledby={instantId}>
            <div className="mb-1 flex items-center justify-between gap-2.5">
              <h3 className={SUB_TITLE} id={instantId}>
                Instant payouts <span className="ml-1 font-extrabold text-success">+{formatMoney(payout.instantTotalCents)}</span>
              </h3>
              <label className="inline-flex cursor-pointer items-center gap-2 text-[12.5px] font-semibold text-muted-foreground">
                <span>Add to total</span>
                <Switch size="sm" checked={addInstantToTotal} onCheckedChange={onAddInstantToTotalChange} />
              </label>
            </div>
            <ul className="m-0 list-none p-0">
              {payout.instantPayouts.map((item) => {
                const label = instantName(item);
                const amount = `+${formatMoney(item.totalCents)}`;
                return (
                  <li
                    className="flex items-center justify-between gap-2.5 border-t border-border py-2 [&>strong]:text-success [&>strong]:tabular-nums"
                    // Two flower pairs, or both colour sets, are the same kind: the number or colour tells them apart
                    key={`${item.kind}-${item.numeral ?? item.colour ?? ''}`}
                    aria-label={`${label}: ${amount}`}
                  >
                    <LedgerName name={label} note={instantPayerNote(item)} />
                    <strong>{amount}</strong>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
