import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTiles, payoutAmount, payoutRegion, queryPayoutAmount } from '@/test/test-utils';

const TWO_DRAGON_PONGS = [
  '1 Characters',
  '2 Characters',
  '3 Characters',
  '4 Circles',
  '5 Circles',
  '6 Circles',
  'East wind',
  'East wind',
  'Red dragon',
  'Red dragon',
  'Red dragon',
  'Green dragon',
  'Green dragon',
  'Green dragon',
];
// 0 tai on a discard (a chicken hand), a win once self-drawn
const CHICKEN_HAND = [
  '1 Characters',
  '2 Characters',
  '3 Characters',
  '4 Circles',
  '5 Circles',
  '6 Circles',
  '7 Bamboo',
  '8 Bamboo',
  '9 Bamboo',
  'West wind',
  'West wind',
  'West wind',
  'North wind',
  'North wind',
];

const open = () => render(<App storage={createMemoryStorage()} />);
const toggle = () => screen.queryByRole('radiogroup', { name: 'How you won' });
const robbed = () => screen.queryByRole('switch', { name: /Robbed a Gang/ });

describe('How you won is asked on the payout card, once the hand is complete', () => {
  it('is not asked while tiles are still missing', async () => {
    const user = userEvent.setup();
    open();
    expect(toggle()).not.toBeInTheDocument();

    await addTiles(user, TWO_DRAGON_PONGS.slice(0, 13));

    expect(toggle()).not.toBeInTheDocument();
    expect(robbed()).not.toBeInTheDocument();
  });

  it('appears inside the payout card with the 14th tile, set to Discard', async () => {
    const user = userEvent.setup();
    open();

    await addTiles(user, TWO_DRAGON_PONGS);

    expect(payoutRegion()).toContainElement(toggle());
    expect(screen.getByRole('radio', { name: 'Discard' })).toBeChecked();
  });

  it('changes the payout from the card', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, TWO_DRAGON_PONGS);
    expect(payoutAmount()).toBe('$4.00');

    await user.click(screen.getByRole('radio', { name: 'Self-draw' }));

    expect(payoutAmount()).toBe('$24.00');
  });

  it('is there for a complete hand that is not a win, because self-drawing it may make it one', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, CHICKEN_HAND);
    expect(queryPayoutAmount()).not.toBeInTheDocument();
    expect(payoutRegion()).toContainElement(toggle());

    await user.click(screen.getByRole('radio', { name: 'Self-draw' }));

    expect(queryPayoutAmount()).toBeInTheDocument();
  });

  it('is always on the card in Quick tai, which has no tiles to wait for', async () => {
    const user = userEvent.setup();
    open();

    await user.click(screen.getByRole('tab', { name: 'Quick tai' }));

    expect(payoutRegion()).toContainElement(toggle());
    expect(robbed()).not.toBeInTheDocument();
  });

  it('is nowhere else on the page', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, TWO_DRAGON_PONGS);

    expect(screen.getAllByRole('radiogroup', { name: 'How you won' })).toHaveLength(1);
  });

  it('the top bar shows it only once the card does', async () => {
    const user = userEvent.setup();
    open();
    const pill = () => screen.getByRole('group', { name: 'Table' });
    expect(within(pill()).queryByRole('button', { name: /^Won by/ })).not.toBeInTheDocument();

    await addTiles(user, TWO_DRAGON_PONGS);

    expect(within(pill()).getByRole('button', { name: /^Won by Discard/ })).toBeInTheDocument();
  });
});

describe('Robbed a Gang, beside the headline on the card', () => {
  it('is a switch that adds 1 tai to a discard win', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, TWO_DRAGON_PONGS);
    expect(payoutRegion()).toContainElement(robbed());

    await user.click(robbed() as HTMLElement);

    expect(payoutAmount()).toBe('$8.00');
  });

  it('is not offered on a self-draw, which robs nobody', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, TWO_DRAGON_PONGS);

    await user.click(screen.getByRole('radio', { name: 'Self-draw' }));

    expect(robbed()).not.toBeInTheDocument();
  });

  it('is offered on a complete hand that is not a win, which it can turn into one', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, CHICKEN_HAND);

    await user.click(robbed() as HTMLElement);

    expect(payoutAmount()).toBe('$2.00');
  });
});
