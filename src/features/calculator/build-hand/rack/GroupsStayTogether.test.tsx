import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTiles, type User } from '@/test/test-utils';

const rack = () => screen.getByRole('region', { name: 'Your hand' });
/** The trays of loose tiles, each as the numbers of its tiles, e.g. "345", with "_" for a slot left empty */
const trays = () =>
  [...rack().querySelectorAll('[data-set-group]')].map((tray) =>
    [...tray.children].map((slot) => slot.getAttribute('data-flip-id')?.split('-')[1] ?? '_').join(''),
  );

/** Two runs of the very same tiles, and three other groups */
async function fullHand(user: User) {
  render(<App storage={createMemoryStorage()} />);
  await addTiles(user, ['3 Circles', '4 Circles', '5 Circles', '3 Circles', '4 Circles', '5 Circles']);
  await addTiles(user, ['2 Characters', '3 Characters', '4 Characters', '6 Bamboo', '7 Bamboo', '8 Bamboo', '9 Circles', '9 Circles']);
}

describe('Taking a tile out of one group leaves the others as they were', () => {
  it('even a group made of the same tiles', async () => {
    const user = userEvent.setup();
    await fullHand(user);
    expect(trays()).toEqual(['234', '345', '345', '678', '99']);

    // the 4 in the first 3-4-5
    await user.click(within(rack()).getAllByRole('button', { name: 'Remove 4 Circles' })[0]!);

    // the 4's place is left empty, so nothing else has to move
    expect(trays()).toEqual(['234', '3_5', '345', '678', '99']);
  });

  it('and putting it back makes the hand whole again', async () => {
    const user = userEvent.setup();
    await fullHand(user);
    await user.click(within(rack()).getAllByRole('button', { name: 'Remove 4 Circles' })[0]!);

    await addTiles(user, ['4 Circles']);

    expect(trays()).toEqual(['234', '345', '345', '678', '99']);
  });

  it('a declared set that loses a tile keeps its other two apart from the same tiles loose', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await user.click(screen.getByRole('tab', { name: 'Chi' }));
    await user.click(screen.getAllByRole('button', { name: 'Chi 3-4-5 Circles' })[0]!);
    await user.click(screen.getByRole('tab', { name: 'Tile' }));
    await addTiles(user, ['3 Circles', '4 Circles', '5 Circles']);

    await user.click(within(rack()).getByRole('button', { name: 'Remove 4 Circles from Chi 3-4-5 Circles' }));

    expect(trays()[0]).toBe('3_5');
    expect(within(rack()).getByRole('status')).toHaveTextContent('5 / 14');
  });

  it('shows one empty place for each tile still missing, and no more', async () => {
    const user = userEvent.setup();
    await fullHand(user);
    const places = () => rack().querySelectorAll('[data-empty-slot]').length;

    await user.click(within(rack()).getAllByRole('button', { name: 'Remove 4 Circles' })[0]!);
    expect(places()).toBe(1);
    await user.click(within(rack()).getByRole('button', { name: 'Remove 7 Bamboo' }));
    expect(places()).toBe(2);
    expect(trays()).toEqual(['234', '3_5', '345', '6_8', '99']);
  });
});
