import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { openQuickTai, openTableSettings, payoutAmount, type User } from '@/test/test-utils';
import { createMemoryStorage } from '@/test/memoryStorage';
import { App } from '@/App';

const eachPlayer = () => screen.getByRole('textbox', { name: '1 tai, each player' });
const selfDrawShare = () => screen.getByRole('textbox', { name: '1 tai, self-draw share' });
/** The winner's payout at an agreed tai, in Quick tai */
const payoutAt = async (user: User, tai: number) => {
  await openQuickTai(user);
  await user.click(screen.getByRole('radio', { name: `${tai} tai` }));
  return payoutAmount();
};
/** Replace an amount in one edit (as a paste or autofill would). */
const retype = async (user: User, input: HTMLElement, value: string) => {
  await user.clear(input);
  await user.paste(value);
};

describe('Custom Table Stakes', () => {
  it('choosing Custom offers $5 / $10 to start, and the stakes button and payout use it', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await openTableSettings(user);

    await user.selectOptions(screen.getByRole('combobox', { name: 'Stakes' }), 'Custom');

    expect(eachPlayer()).toHaveValue('5.00');
    expect(selfDrawShare()).toHaveValue('10.00');
    expect(screen.getByRole('button', { name: /Stakes \$5 \/ \$10/ })).toBeInTheDocument();
    // 3 tai at $5 / $10 under Shooter pay: 2 × $20 + $40
    expect(await payoutAt(user, 3)).toBe('$80.00');
  });

  it('keying in $3 / $5 changes the payout, and the amounts are remembered', async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    const first = render(<App storage={storage} />);
    await openTableSettings(user);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Stakes' }), 'Custom');

    await retype(user, eachPlayer(), '3');
    await retype(user, selfDrawShare(), '5');

    // 3 tai at $3 / $5: 2 × $12 + $20
    expect(await payoutAt(user, 3)).toBe('$44.00');

    first.unmount();
    render(<App storage={storage} />);
    expect(screen.getByRole('button', { name: /Stakes \$3 \/ \$5/ })).toBeInTheDocument();
    await openTableSettings(user);
    expect(screen.getByRole('combobox', { name: 'Stakes' })).toHaveDisplayValue('Custom');
    expect(eachPlayer()).toHaveValue('3.00');
  });

  it('the self-draw share follows double the per-player amount', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await openTableSettings(user);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Stakes' }), 'Custom');

    await retype(user, eachPlayer(), '2');

    expect(selfDrawShare()).toHaveValue('4.00');
    expect(screen.getByRole('button', { name: /Stakes \$2 \/ \$4/ })).toBeInTheDocument();
  });

  it('recalculates the share even after the host has typed their own, here or on an earlier visit', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage(JSON.stringify({ stakesId: 'custom', customStakes: { u: 300, s: 500 } }))} />);
    await openTableSettings(user);
    expect(selfDrawShare()).toHaveValue('5.00');

    await retype(user, eachPlayer(), '2');
    expect(selfDrawShare()).toHaveValue('4.00');

    // and can still be changed from there
    await retype(user, selfDrawShare(), '3');
    expect(screen.getByRole('button', { name: /Stakes \$2 \/ \$3/ })).toBeInTheDocument();
    await retype(user, eachPlayer(), '1');
    expect(selfDrawShare()).toHaveValue('2.00');
  });

  it.each([
    ['0', 'Enter an amount above $0.00'],
    ['-4', 'Enter an amount above $0.00'],
    ['abc', 'Enter an amount in dollars, like 5 or 2.50'],
    // a comma typed for the decimal point must not quietly become $250 or $5
    ['2,50', 'Enter an amount in dollars, like 5 or 2.50'],
    ['0,5', 'Enter an amount in dollars, like 5 or 2.50'],
    ['0,500', 'Enter an amount in dollars, like 5 or 2.50'],
    ['20000', 'Enter $10,000.00 or less'],
  ])('rejects %s with “%s” and keeps the last good stakes', async (typed, message) => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await openTableSettings(user);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Stakes' }), 'Custom');

    await retype(user, eachPlayer(), typed);

    expect(eachPlayer()).toHaveAccessibleDescription(message);
    expect(eachPlayer()).toBeInvalid();
    expect(screen.getByRole('button', { name: /Stakes \$5 \/ \$10/ })).toBeInTheDocument();
  });

  it('accepts a comma that separates thousands', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await openTableSettings(user);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Stakes' }), 'Custom');

    await retype(user, eachPlayer(), '1,000');

    expect(eachPlayer()).toBeValid();
    expect(screen.getByRole('button', { name: /Stakes \$1,000 \/ \$2,000/ })).toBeInTheDocument();
  });

  it('switching back to a preset keeps the custom amounts for next time', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await openTableSettings(user);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Stakes' }), 'Custom');
    await retype(user, eachPlayer(), '3');

    await user.selectOptions(screen.getByRole('combobox', { name: 'Stakes' }), '$1 / $2');
    expect(screen.queryByRole('textbox', { name: '1 tai, each player' })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Stakes' }), 'Custom');

    expect(eachPlayer()).toHaveValue('3.00');
  });

  it('falls back to the default 50¢ / $1 stakes when the saved custom amounts are unreadable', () => {
    render(<App storage={createMemoryStorage(JSON.stringify({ stakesId: 'custom', customStakes: { u: -100, s: 'ten' } }))} />);

    expect(screen.getByRole('button', { name: /Stakes 50¢ \/ \$1/ })).toBeInTheDocument();
  });

  it('a per-player amount whose double is over the limit is not applied, so the table keeps stakes it can reload', async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    render(<App storage={storage} />);
    await openTableSettings(user);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Stakes' }), 'Custom');

    await retype(user, eachPlayer(), '6000');

    expect(JSON.parse(storage.read() ?? '{}').customStakes).toEqual({ u: 500, s: 1000 });
    expect(screen.getByRole('button', { name: /Stakes \$5 \/ \$10/ })).toBeInTheDocument();
  });

  it('the self-draw share must be at least the per-player amount', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await openTableSettings(user);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Stakes' }), 'Custom');

    await retype(user, selfDrawShare(), '4');

    expect(selfDrawShare()).toHaveAccessibleDescription('Make this at least the per-player amount, $5.00');
    expect(screen.getByRole('button', { name: /Stakes \$5 \/ \$10/ })).toBeInTheDocument();
  });
});
