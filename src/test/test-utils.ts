// Shared test utilities (the Testing Library convention for helpers): drive the whole app through its screens.

import { screen, within } from '@testing-library/react';
import type userEvent from '@testing-library/user-event';

export type User = ReturnType<typeof userEvent.setup>;

/** The red payout card and its receipt */
export const payoutRegion = () => screen.getByRole('region', { name: 'Payout' });

/** What the winner collects, as the card shows it */
export const payoutAmount = () => within(payoutRegion()).getByTestId('payout-amount').textContent;

/** The amount's element, or null while the card has nothing to pay (tiles to go, not a win) */
export const queryPayoutAmount = () => within(payoutRegion()).queryByTestId('payout-amount');

/** Open Table settings from the stakes button in the nav bar */
export const openTableSettings = (user: User) => user.click(screen.getByRole('button', { name: /Stakes/ }));

/** Go to the Calculate page and switch to Quick tai */
export async function openQuickTai(user: User) {
  await user.click(screen.getByRole('button', { name: 'Calculate' }));
  await user.click(screen.getByRole('tab', { name: 'Quick tai' }));
}

/** Tap one tile into the Build hand rack by its name, e.g. "5 Circles" or "East wind" (a name with brackets, like "1 Bamboo \\\\(bird\\\\)", is a regular expression, so escape them) */
export const addTile = (user: User, name: string) =>
  user.click(
    within(screen.getByRole('region', { name: 'Add a Tile (牌)' })).getByRole('button', { name: new RegExp(`^Add ${name}(?=$|[,.\\s])`) }),
  );

/** Tap several tiles in, in order */
export async function addTiles(user: User, names: string[]) {
  for (const name of names) await addTile(user, name);
}
