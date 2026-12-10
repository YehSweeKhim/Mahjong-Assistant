import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTile, addTiles, payoutRegion, type User } from '@/test/test-utils';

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

let vibrate: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vibrate = vi.fn();
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
});
afterEach(() => {
  delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
  document.querySelectorAll('[data-coin], [data-flight]').forEach((n) => n.remove());
});

const open = () => render(<App storage={createMemoryStorage()} />);
const seat = (user: User, name: string) =>
  user.click(within(screen.getByRole('radiogroup', { name: 'Your seat' })).getByRole('radio', { name }));
/** Animations that never finish: enough to see what was started */
const neverFinishing = () => {
  HTMLElement.prototype.animate = () => ({ finished: new Promise<void>(() => {}), cancel() {} }) as unknown as Animation;
};
const WIN = [20, 40, 20, 40, 60];

describe('haptic ticks', () => {
  it('on adding a tile, toggling a bonus tile, and changing seat or win method', async () => {
    const user = userEvent.setup();
    open();

    await addTile(user, '5 Circles');
    await user.click(screen.getByRole('button', { name: /^Cat\b/ }));
    await seat(user, 'South');
    // how you won is asked once there is a hand to pay for; Quick tai always has one
    await user.click(screen.getByRole('tab', { name: 'Quick tai' }));
    await user.click(screen.getByRole('radio', { name: /Self-draw/ }));

    expect(vibrate.mock.calls.map((c) => c[0])).toEqual([10, 10, 10, 10]);
  });

  it('a longer pattern when the hand becomes a win', async () => {
    const user = userEvent.setup();
    open();

    await addTiles(user, TWO_DRAGON_PONGS);

    expect(vibrate.mock.calls.filter((c) => Array.isArray(c[0])).map((c) => c[0])).toEqual([WIN]);
  });
});

describe('completing a hand', () => {
  const wins = () => vibrate.mock.calls.filter((c) => Array.isArray(c[0])).length;

  it('celebrates with coins once, when the hand first becomes a win', async () => {
    const user = userEvent.setup();
    neverFinishing();
    open();

    await addTiles(user, TWO_DRAGON_PONGS.slice(0, 13));
    expect(document.querySelector('[data-coin]')).toBeNull();

    await addTile(user, 'Green dragon');

    expect(document.querySelectorAll('[data-coin]').length).toBeGreaterThan(8);
    expect(wins()).toBe(1);
  });

  it('does not celebrate again while the hand stays a win', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, TWO_DRAGON_PONGS);

    await seat(user, 'South');
    await user.click(screen.getByRole('radio', { name: /Self-draw/ }));

    expect(wins()).toBe(1);
  });

  it('does not celebrate on coming back to a hand that had already won', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, TWO_DRAGON_PONGS);

    await user.click(screen.getByRole('button', { name: 'Guide' }));
    await user.click(screen.getByRole('button', { name: 'Calculate' }));

    expect(wins()).toBe(1);
  });
});

describe('a big win: a hand that reaches the tai limit', () => {
  const THREE_GREAT_SCHOLARS = [
    'Red dragon',
    'Red dragon',
    'Red dragon',
    'Green dragon',
    'Green dragon',
    'Green dragon',
    'White dragon',
    'White dragon',
    'White dragon',
    '1 Characters',
    '2 Characters',
    '3 Characters',
    'East wind',
    'East wind',
  ];
  const shimmer = () => document.querySelector('[data-shimmer]');
  const coins = () => document.querySelectorAll('[data-coin]').length;

  it('rains coins and sweeps a gold shimmer across the card', async () => {
    const user = userEvent.setup();
    neverFinishing();
    open();

    await addTiles(user, THREE_GREAT_SCHOLARS);

    expect(shimmer()).not.toBeNull();
    expect(coins()).toBeGreaterThan(40);
  });

  it('is saved for those: an ordinary win has only its coin burst', async () => {
    const user = userEvent.setup();
    neverFinishing();
    open();

    await addTiles(user, TWO_DRAGON_PONGS);

    expect(shimmer()).toBeNull();
    expect(coins()).toBeLessThan(20);
  });
});

describe('instant payout coins', () => {
  const coins = () => document.querySelectorAll('[data-coin]').length;

  it('fly when a tile completes a pair that pays at once, and not before', async () => {
    const user = userEvent.setup();
    neverFinishing();
    open();

    await user.click(screen.getByRole('button', { name: /^Cat\b/ }));
    expect(coins()).toBe(0);

    await user.click(screen.getByRole('button', { name: /^Rat\b/ }));
    expect(coins()).toBeGreaterThan(3);
  });

  it('fly when an instant payout is counted in Quick tai, and not when one is taken off', async () => {
    const user = userEvent.setup();
    neverFinishing();
    open();
    await user.click(screen.getByRole('tab', { name: 'Quick tai' }));

    await user.click(screen.getByRole('button', { name: 'More: Concealed Gang (暗杠)' }));
    expect(coins()).toBeGreaterThan(3);

    document.querySelectorAll('[data-coin]').forEach((c) => c.remove());
    await user.click(screen.getByRole('button', { name: 'Fewer: Concealed Gang (暗杠)' }));
    expect(coins()).toBe(0);
  });
});

describe('the amount', () => {
  const direction = () => within(payoutRegion()).getByTestId('payout-amount').firstElementChild?.getAttribute('data-direction');

  it('rises when it goes up and drops in from above when it goes down', async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole('tab', { name: 'Quick tai' }));

    await user.click(screen.getByRole('radio', { name: '4 tai' }));
    expect(direction()).toBe('up');

    await user.click(screen.getByRole('radio', { name: '1 tai' }));
    expect(direction()).toBe('down');
  });
});
