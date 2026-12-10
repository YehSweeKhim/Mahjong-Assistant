import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTiles, payoutRegion, type User } from '@/test/test-utils';

const open = () => render(<App storage={createMemoryStorage()} />);
const tap = (user: User, name: RegExp) => user.click(screen.getByRole('button', { name }));
const instant = () => within(payoutRegion()).queryByRole('group', { name: /^Instant payouts/ });

describe('Instant payouts show on the card before the hand is won', () => {
  it('lists Cat + Rat on an empty hand, with who pays', async () => {
    const user = userEvent.setup();
    open();

    await tap(user, /^Cat\b/);
    expect(instant()).not.toBeInTheDocument();
    await tap(user, /^Rat\b/);

    // 50¢ / $1: $1 from each of three players
    expect(instant()).toHaveAccessibleName('Instant payouts +$3.00');
    expect(within(instant()!).getByRole('listitem', { name: 'Cat + Rat: +$3.00' })).toHaveTextContent('$1.00 from each player');
    expect(within(payoutRegion()).getByText('14 to go')).toBeInTheDocument();
  });

  it('lists a declared Gang too, and adds them up', async () => {
    const user = userEvent.setup();
    open();
    await tap(user, /^Cat\b/);
    await tap(user, /^Rat\b/);
    await user.click(screen.getByRole('tab', { name: 'Concealed Gang' }));

    await tap(user, /^Concealed Gang of Red dragon$/i);

    expect(within(instant()!).getAllByRole('listitem')).toHaveLength(2);
    expect(instant()).toHaveAccessibleName('Instant payouts +$6.00');
  });

  it('keeps them on a full hand that is not a win', async () => {
    const user = userEvent.setup();
    open();
    await tap(user, /^Cat\b/);
    await tap(user, /^Rat\b/);

    await addTiles(user, [
      '1 Characters',
      '4 Characters',
      '7 Characters',
      '2 Circles',
      '5 Circles',
      '8 Circles',
      '3 Bamboo',
      '6 Bamboo',
      '9 Bamboo',
      'East wind',
      'South wind',
      'West wind',
      'North wind',
      'Red dragon',
    ]);

    expect(within(payoutRegion()).getByText('Not a win yet')).toBeInTheDocument();
    expect(instant()).toBeInTheDocument();
  });
});
