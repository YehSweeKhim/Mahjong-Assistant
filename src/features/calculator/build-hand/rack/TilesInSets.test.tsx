import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTiles, payoutRegion, type User } from '@/test/test-utils';

const rack = () => screen.getByRole('region', { name: 'Your hand' });
const count = () => within(rack()).getByRole('status').textContent;
const tap = (user: User, name: string) => user.click(within(rack()).getByRole('button', { name }));

async function declare(user: User, mode: string, set: string) {
  await user.click(screen.getByRole('tab', { name: mode }));
  await user.click(screen.getAllByRole('button', { name: set })[0]!);
  await user.click(screen.getByRole('tab', { name: 'Tile' }));
}

describe('The tiles in a set can be handled one at a time', () => {
  it('tapping one tile of a Chi takes out just that tile, and keeps the other two in the hand', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await declare(user, 'Chi', 'Chi 3-4-5 Circles');

    await tap(user, 'Remove 4 Circles from Chi 3-4-5 Circles');

    expect(within(rack()).queryByRole('group', { name: 'Chi 3-4-5 Circles' })).not.toBeInTheDocument();
    expect(within(rack()).getByRole('button', { name: 'Remove 3 Circles' })).toBeInTheDocument();
    expect(within(rack()).getByRole('button', { name: 'Remove 5 Circles' })).toBeInTheDocument();
    expect(count()).toBe('2 / 14');
  });

  it('a Gang gives up one tile and leaves three', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await declare(user, 'Gang', 'Gang of East wind');

    await user.click(within(rack()).getAllByRole('button', { name: 'Remove East wind from Gang of East wind' })[0]!);

    expect(within(rack()).getAllByRole('button', { name: 'Remove East wind' })).toHaveLength(3);
    expect(count()).toBe('3 / 14');
  });

  it('one Undo puts the set back', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await declare(user, 'Chi', 'Chi 3-4-5 Circles');
    await tap(user, 'Remove 4 Circles from Chi 3-4-5 Circles');

    await user.click(screen.getByRole('button', { name: 'Undo' }));

    expect(within(rack()).getByRole('group', { name: 'Chi 3-4-5 Circles' })).toBeInTheDocument();
    expect(count()).toBe('0 / 11');
  });

  it('on a full hand, a tile in a Chi can be marked as the winning tile', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await declare(user, 'Chi', 'Chi 3-4-5 Circles');
    await addTiles(user, ['1 Characters', '2 Characters', '3 Characters', '4 Characters', '5 Characters', '6 Characters']);
    await addTiles(user, ['7 Bamboo', '8 Bamboo', '9 Bamboo', '2 Circles', '2 Circles']);

    await tap(user, '3 Circles in Chi 3-4-5 Circles. Make this the winning tile');

    expect(within(rack()).getByRole('button', { name: '3 Circles, winning tile' })).toBeInTheDocument();
    // the Chi stays together
    expect(within(rack()).getByRole('group', { name: 'Chi 3-4-5 Circles' })).toBeInTheDocument();
    expect(count()).toBe('11 / 11');
    expect(within(payoutRegion()).getByTestId('payout-amount')).toBeInTheDocument();
  });
});
