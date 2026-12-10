import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { payoutAmount, payoutRegion, type User } from '@/test/test-utils';
import { createMemoryStorage } from '@/test/memoryStorage';
import { App } from '@/App';

const startQuickTai = async (user: User, tai = 3) => {
  render(<App storage={createMemoryStorage()} />);
  await user.click(screen.getByRole('tab', { name: 'Quick tai' }));
  await user.click(screen.getByRole('radio', { name: `${tai} tai` }));
};
const instantPanel = () => screen.getByRole('region', { name: 'Instant payouts' });

describe('Instant payouts in Quick tai', () => {
  it('offers three steppers starting at 0, with minus disabled at 0', async () => {
    const user = userEvent.setup();
    await startQuickTai(user);

    for (const name of ['Exposed Gang (明杠)', 'Concealed Gang (暗杠)', 'Animal or flower payout']) {
      expect(within(instantPanel()).getByRole('spinbutton', { name })).toHaveAttribute('aria-valuenow', '0');
      expect(within(instantPanel()).getByRole('button', { name: `Fewer: ${name}` })).toBeDisabled();
    }
    // No bites, no Instant payouts block in the receipt
    expect(within(payoutRegion()).queryByRole('heading', { name: /Instant payouts/ })).not.toBeInTheDocument();
  });

  it('adds the bites to what the winner collects, itemised in the receipt, and Add to total takes them out again', async () => {
    const user = userEvent.setup();
    await startQuickTai(user, 3);

    // 3 tai at 50¢ / $1 under Shooter pay: $8.00. Concealed gang: $1 from each of 3 = $3.00. Exposed gang: 50¢ × 3 = $1.50.
    await user.click(within(instantPanel()).getByRole('button', { name: 'More: Concealed Gang (暗杠)' }));
    await user.click(within(instantPanel()).getByRole('button', { name: 'More: Exposed Gang (明杠)' }));
    expect(within(instantPanel()).getByRole('button', { name: 'Fewer: Concealed Gang (暗杠)' })).toBeEnabled();

    expect(payoutAmount()).toBe('$12.50');
    const block = within(payoutRegion()).getByRole('group', { name: /Instant payouts/ });
    expect(within(block).getByText('+$4.50')).toBeInTheDocument();
    expect(within(block).getByRole('listitem', { name: 'Exposed Gang (明杠) × 1: +$1.50' })).toBeInTheDocument();
    expect(within(block).getByRole('listitem', { name: 'Concealed Gang (暗杠) × 1: +$3.00' })).toBeInTheDocument();

    const addToTotal = within(block).getByRole('switch', { name: 'Add to total' });
    expect(addToTotal).toBeChecked();
    await user.click(addToTotal);
    expect(payoutAmount()).toBe('$8.00');
  });

  it('with "Exposed Gang: discarder pays" on, the exposed Gang line says the discarder pays', async () => {
    const user = userEvent.setup();
    await startQuickTai(user);
    await user.click(screen.getByRole('button', { name: /Stakes/ }));
    await user.click(screen.getByRole('switch', { name: /Exposed Gang \(明杠\): discarder pays/ }));
    await user.click(screen.getByRole('button', { name: 'Calculate' }));

    await user.click(within(instantPanel()).getByRole('button', { name: 'More: Exposed Gang (明杠)' }));

    const block = within(payoutRegion()).getByRole('group', { name: /Instant payouts/ });
    expect(within(block).getByText('$1.50 from whoever threw the Gang tile')).toBeInTheDocument();
  });

  it('bites are not capped: a hand at the 5-tai limit still collects every bite', async () => {
    const user = userEvent.setup();
    await startQuickTai(user, 5);
    for (let i = 0; i < 4; i++) await user.click(within(instantPanel()).getByRole('button', { name: 'More: Concealed Gang (暗杠)' }));

    // 5 tai: $32.00, plus 4 concealed gangs at $3.00
    expect(payoutAmount()).toBe('$44.00');
  });

  it('the stepper value also moves with the arrow keys, never below 0', async () => {
    const user = userEvent.setup();
    await startQuickTai(user);
    const animal = within(instantPanel()).getByRole('spinbutton', { name: 'Animal or flower payout' });

    animal.focus();
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowDown}');
    expect(animal).toHaveAttribute('aria-valuenow', '1');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(animal).toHaveAttribute('aria-valuenow', '0');
  });

  it('An Yao 2× on (the default): a counter for payouts held at the start, which pay double', async () => {
    const user = userEvent.setup();
    await startQuickTai(user, 3);

    await user.click(within(instantPanel()).getByRole('button', { name: 'More: Held at the start (An Yao 暗咬)' }));

    // $8.00 hand + $2.00 from each of 3
    expect(payoutAmount()).toBe('$14.00');
    const block = within(payoutRegion()).getByRole('group', { name: /Instant payouts/ });
    expect(within(block).getByRole('listitem', { name: 'Held at the start (An Yao 暗咬) × 1: +$6.00' })).toBeInTheDocument();
  });

  it('An Yao 2× off: the start-of-game counter is hidden and no longer counts', async () => {
    const user = userEvent.setup();
    await startQuickTai(user, 3);
    await user.click(within(instantPanel()).getByRole('button', { name: 'More: Held at the start (An Yao 暗咬)' }));

    await user.click(screen.getByRole('button', { name: /Stakes/ }));
    await user.click(screen.getByRole('switch', { name: /An Yao/ }));
    await user.click(screen.getByRole('button', { name: 'Calculate' }));

    expect(within(instantPanel()).queryByRole('spinbutton', { name: 'Held at the start (An Yao 暗咬)' })).not.toBeInTheDocument();
    expect(payoutAmount()).toBe('$8.00');
  });
});

describe('Instant payouts stop at what one hand can really have', () => {
  const more = (name: string) => screen.getByRole('button', { name: `More: ${name}` });
  const openQuick = async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await user.click(screen.getByRole('tab', { name: 'Quick tai' }));
    return user;
  };

  it('4 Gangs in all, exposed and concealed together, since a hand has four sets', async () => {
    const user = await openQuick();

    for (const name of ['Exposed Gang (明杠)', 'Concealed Gang (暗杠)', 'Concealed Gang (暗杠)', 'Concealed Gang (暗杠)'])
      await user.click(more(name));

    expect(more('Exposed Gang (明杠)')).toBeDisabled();
    expect(more('Concealed Gang (暗杠)')).toBeDisabled();
    expect(more('Animal or flower payout')).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Fewer: Concealed Gang (暗杠)' }));
    expect(more('Exposed Gang (明杠)')).toBeEnabled();
  });

  it('5 animal and flower payouts in all: two animal pairs, your flower pair and two colour sets', async () => {
    const user = await openQuick();

    for (let i = 0; i < 4; i++) await user.click(more('Animal or flower payout'));
    await user.click(more('Held at the start (An Yao 暗咬)'));

    expect(more('Animal or flower payout')).toBeDisabled();
    expect(more('Held at the start (An Yao 暗咬)')).toBeDisabled();
    expect(more('Concealed Gang (暗杠)')).toBeEnabled();
  });

  it('the arrow keys stop there too', async () => {
    const user = await openQuick();
    screen.getByRole('spinbutton', { name: 'Concealed Gang (暗杠)' }).focus();

    await user.keyboard('{ArrowUp>7/}');

    expect(screen.getByRole('spinbutton', { name: 'Concealed Gang (暗杠)' })).toHaveAttribute('aria-valuenow', '4');
  });
});

describe('The An Yao count when Table settings change', () => {
  const anYaoCount = () => within(instantPanel()).getByRole('spinbutton', { name: 'Held at the start (An Yao 暗咬)' });
  const goToSettings = (user: User) => user.click(screen.getByRole('button', { name: /^Stakes .*Table settings$/ }));
  const backToCalculate = (user: User) => user.click(screen.getByRole('button', { name: 'Calculate' }));
  const withOneCounted = async () => {
    const user = userEvent.setup();
    await startQuickTai(user);
    await user.click(within(instantPanel()).getByRole('button', { name: 'More: Held at the start (An Yao 暗咬)' }));
    return user;
  };

  it('stays through a change of stakes', async () => {
    const user = await withOneCounted();

    await goToSettings(user);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Stakes' }), '$1 / $2');
    await backToCalculate(user);

    expect(anYaoCount()).toHaveAttribute('aria-valuenow', '1');
  });

  it('is dropped by switching the An Yao rule off, so switching it on again starts at 0', async () => {
    const user = await withOneCounted();

    await goToSettings(user);
    await user.click(screen.getByRole('switch', { name: /An Yao/ }));
    await user.click(screen.getByRole('switch', { name: /An Yao/ }));
    await backToCalculate(user);

    expect(anYaoCount()).toHaveAttribute('aria-valuenow', '0');
  });
});
