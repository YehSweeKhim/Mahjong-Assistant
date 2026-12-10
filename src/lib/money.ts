import { getTableStakesPreset, MAX_CUSTOM_STAKE_CENTS, type TableSettings } from '@/rules';

const DOLLARS = new Intl.NumberFormat('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const DOLLARS_WHOLE = new Intl.NumberFormat('en-SG', { maximumFractionDigits: 0 });

/** Format integer cents as dollars, e.g. 600 → "$6.00", 819200 → "$8,192.00", -200 → "-$2.00". */
export function formatMoney(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  return `${sign}$${DOLLARS.format(Math.abs(cents) / 100)}`;
}

/** Money the way players say it at the table: 30¢, $5, $2.50, $8,192. */
export function formatStake(cents: number): string {
  if (cents > 0 && cents < 100) return `${cents}¢`;
  return cents % 100 === 0 ? `$${DOLLARS_WHOLE.format(cents / 100)}` : formatMoney(cents);
}

/** The table's stakes as shown on the stakes button: a preset's name, or the Custom 1-tai amounts. */
export function stakesLabel(settings: TableSettings): string {
  return settings.stakesId === 'custom'
    ? `${formatStake(settings.customStakes.u)} / ${formatStake(settings.customStakes.s)}`
    : getTableStakesPreset(settings.stakesId).label;
}

/** Read a typed dollar amount as whole cents for Custom stakes, or say what to fix. */
export function parseStakeAmount(text: string): { cents: number } | { error: string } {
  const typed = text.trim().replace(/^\$/, '');
  // Drop commas only where they separate thousands. "2,50" meant $2.50, so it's refused rather than read as $250
  const cleaned = /^-?[1-9]\d{0,2}(,\d{3})+(\.\d{0,2})?$/.test(typed) ? typed.replace(/,/g, '') : typed;
  if (!/^-?\d+(\.\d{0,2})?$|^-?\.\d{1,2}$/.test(cleaned)) return { error: 'Enter an amount in dollars, like 5 or 2.50' };
  const cents = Math.round(Number(cleaned) * 100);
  if (cents <= 0) return { error: 'Enter an amount above $0.00' };
  if (cents > MAX_CUSTOM_STAKE_CENTS) return { error: `Enter ${formatMoney(MAX_CUSTOM_STAKE_CENTS)} or less` };
  return { cents };
}

/** Cents as a plain amount for an input field, e.g. 500 → "5.00". */
export function formatAmountInput(cents: number): string {
  return (cents / 100).toFixed(2);
}
