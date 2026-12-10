import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTiles, payoutRegion, type User } from '@/test/test-utils';

const flower = (user: User, name: RegExp) =>
  user.click(within(screen.getByRole('region', { name: 'Flowers & animals' })).getByRole('button', { name }));

async function winningHand(user: User) {
  render(<App storage={createMemoryStorage()} />);
  await addTiles(user, ['1 Circles', '1 Circles', '1 Circles', '2 Circles', '2 Circles', '2 Circles', '3 Circles']);
  await addTiles(user, ['3 Circles', '3 Circles', '4 Circles', '4 Circles', '4 Circles', '5 Circles', '5 Circles']);
}

/** The names of the instant payouts listed under See who pays */
const rows = () =>
  within(within(payoutRegion()).getByRole('group', { name: /^Instant payouts/ }))
    .getAllByRole('listitem')
    .map((row) => row.getAttribute('aria-label')!.split(':')[0]);

describe('The receipt lists the instant payouts you have, and no others', () => {
  it('with two flower pairs, as flowers and animals come and go', async () => {
    const user = userEvent.setup();
    await winningHand(user);
    for (const name of [/^Red 1 flower/, /^Blue 1 flower/, /^Red 2 flower/, /^Blue 2 flower/]) await flower(user, name);
    expect(rows()).toEqual(['Two flowers numbered 1', 'Two flowers numbered 2']);

    await flower(user, /^Cat/);
    await flower(user, /^Rat/);
    expect(rows()).toEqual(['Cat + Rat', 'Two flowers numbered 1', 'Two flowers numbered 2']);

    await flower(user, /^Red 1 flower/);
    expect(rows()).toEqual(['Cat + Rat', 'Two flowers numbered 2']);
    await flower(user, /^Blue 2 flower/);
    expect(rows()).toEqual(['Cat + Rat']);
  });
});

describe('The red card says what the total includes right under how it adds up', () => {
  it('before the Robbed a Gang switch, not after it', async () => {
    const user = userEvent.setup();
    await winningHand(user);
    await flower(user, /^Cat/);
    await flower(user, /^Rat/);

    const includes = within(payoutRegion()).getByText(/^Includes .* in instant payouts$/);
    const robbed = within(payoutRegion()).getByRole('switch', { name: /Robbed a Gang/ });

    expect(includes.previousElementSibling).toHaveTextContent(/^Shooter pays/);
    expect(includes.compareDocumentPosition(robbed) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
