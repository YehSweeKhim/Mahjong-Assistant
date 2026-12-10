import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTiles, payoutRegion, type User } from '@/test/test-utils';

const rack = () => screen.getByRole('region', { name: 'Your hand' });
const chi = () => within(rack()).getByRole('group', { name: 'Chi 3-4-5 Circles' });
const winners = () => within(rack()).getAllByRole('button', { name: /, winning tile$/ });
const scored = () => payoutRegion().textContent;

/** A declared Chi of 3-4-5, with a second 3-4-5 of the same tiles loose in the hand */
async function twoOfTheSameRun(user: User) {
  render(<App storage={createMemoryStorage()} />);
  await user.click(screen.getByRole('tab', { name: 'Chi' }));
  await user.click(screen.getAllByRole('button', { name: 'Chi 3-4-5 Circles' })[0]!);
  await user.click(screen.getByRole('tab', { name: 'Tile' }));
  await addTiles(user, ['3 Circles', '4 Circles', '5 Circles', '2 Characters', '3 Characters', '4 Characters']);
  await addTiles(user, ['6 Bamboo', '7 Bamboo', '8 Bamboo', '9 Circles', '9 Circles']);
  await user.click(screen.getByRole('radio', { name: 'Self-draw' }));
}

const inTheChi = (user: User) => user.click(within(chi()).getByRole('button', { name: /^3 Circles in Chi/ }));
const looseThree = (user: User) => user.click(within(rack()).getByRole('button', { name: '3 Circles. Make this the winning tile' }));

describe('胡 can move between a set and the same tile elsewhere', () => {
  it('goes to the one tapped, back and forth, with only one 胡 at a time', async () => {
    const user = userEvent.setup();
    await twoOfTheSameRun(user);

    for (let round = 0; round < 2; round++) {
      await inTheChi(user);
      expect(winners()).toHaveLength(1);
      expect(chi()).toContainElement(winners()[0]!);

      await looseThree(user);
      expect(winners()).toHaveLength(1);
      expect(chi()).not.toContainElement(winners()[0]!);
    }
  });

  it('adjusts the score each way: the Chi counts as taken from someone only while 胡 is outside it', async () => {
    const user = userEvent.setup();
    await twoOfTheSameRun(user);
    await looseThree(user);
    const outside = scored();
    expect(outside).not.toContain('Men Qing');

    await inTheChi(user);
    expect(scored()).toContain('Men Qing');

    await looseThree(user);
    expect(scored()).toBe(outside);
  });

  it('one Undo puts 胡 back where it was', async () => {
    const user = userEvent.setup();
    await twoOfTheSameRun(user);
    await looseThree(user);
    await inTheChi(user);

    await user.click(screen.getByRole('button', { name: 'Undo' }));

    expect(chi()).not.toContainElement(winners()[0]!);
  });
});
