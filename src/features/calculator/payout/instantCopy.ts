// What an Instant Payout is called and who pays it, as both payout cards word it.
import { capitalise, type InstantKind, type InstantPayout } from '@/rules';
import { formatMoney } from '@/lib/money';
import { INSTANT_COPY } from '@/features/calculator/quick-tai/InstantPayoutSteppers';

/** Who pays one Instant Payout, e.g. "$1.00 from each player". */
export function instantPayerNote(item: InstantPayout): string {
  const payer = item.payers[0];
  if (!payer) return '';
  const each = formatMoney(payer.centsEach);
  if (payer.role === 'gangDiscarder') return `${each} from whoever threw the Gang tile`;
  if (payer.role === 'seatPlayer' && payer.wind) return `${each} from the ${capitalise(payer.wind)} player`;
  return `${each} from each player`;
}

/** An Instant Payout's name. Quick tai's are counted ("Concealed gang × 2"); a bonus tile payout is one thing and says whether An Yao doubled it. */
export function instantName(item: InstantPayout): string {
  if (item.kind in INSTANT_COPY) return `${INSTANT_COPY[item.kind as InstantKind].name} × ${item.count}`;
  const name =
    item.kind === 'catRat'
      ? 'Cat + Rat'
      : item.kind === 'roosterCentipede'
        ? 'Rooster + Centipede'
        : item.kind === 'flowerPair'
          ? `Two flowers numbered ${item.numeral}`
          : `${capitalise(item.colour ?? 'red')} flower set`;
  return item.doubled ? `${name} (An Yao 暗咬 2×)` : name;
}
