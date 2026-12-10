import { useState } from 'react';
import { isValidCustomStakes, type StakesStep } from '@/rules';
import { AmountField } from './AmountField';
import { formatAmountInput, formatMoney, parseStakeAmount } from '@/lib/money';

interface Props {
  stakes: StakesStep;
  onChange: (stakes: StakesStep) => void;
}

/**
 * The host's Custom 1-tai amounts. Each valid edit applies at once; an invalid one shows what to fix
 * and leaves the table on its last good stakes, so what's saved can always be loaded back. Changing the
 * per-player amount fills in double as the self-draw share, which the host can then change.
 */
export function CustomStakesFields({ stakes, onChange }: Props) {
  const [eachText, setEachText] = useState(() => formatAmountInput(stakes.u));
  const [shareText, setShareText] = useState(() => formatAmountInput(stakes.s));

  const each = parseStakeAmount(eachText);
  const share = parseStakeAmount(shareText);
  const shareError =
    'error' in share
      ? share.error
      : 'cents' in each && share.cents < each.cents
        ? `Make this at least the per-player amount, ${formatMoney(each.cents)}`
        : undefined;

  /** Apply the two fields only when together they make stakes the app can use and reload. */
  const apply = (nextEach: string, nextShare: string) => {
    const u = parseStakeAmount(nextEach);
    const s = parseStakeAmount(nextShare);
    if ('cents' in u && 'cents' in s && isValidCustomStakes({ u: u.cents, s: s.cents })) onChange({ u: u.cents, s: s.cents });
  };

  const changeEach = (text: string) => {
    setEachText(text);
    const parsed = parseStakeAmount(text);
    const nextShare = 'cents' in parsed ? formatAmountInput(2 * parsed.cents) : shareText;
    setShareText(nextShare);
    apply(text, nextShare);
  };

  const changeShare = (text: string) => {
    setShareText(text);
    apply(eachText, text);
  };

  return (
    <div className="mt-3.5 mb-4 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-x-4 gap-y-3 max-phone:grid-cols-1">
      <AmountField
        label="1 tai, each player"
        hint="How much one player pays you for 1 tai"
        text={eachText}
        error={'error' in each ? each.error : undefined}
        onChange={changeEach}
      />
      <AmountField
        label="1 tai, self-draw share"
        hint="How much each player pays if you draw the winning tile. Usually double"
        text={shareText}
        error={shareError}
        onChange={changeShare}
      />
    </div>
  );
}
