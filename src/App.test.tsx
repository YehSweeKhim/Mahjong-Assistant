import { loadDeviceSettings, saveDeviceSettings, type SettingsStorage } from '@/lib/deviceSettings';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { payoutRegion } from '@/test/test-utils';
import { createMemoryStorage } from '@/test/memoryStorage';
import { App } from './App';

describe('Quick Tai Lookup', () => {
  it('a 2-tai Self-Draw at $0.50/$1.00 shows each opponent paying $2.00 and the winner collecting $6.00', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);

    await user.click(screen.getByRole('tab', { name: 'Quick tai' }));
    await user.click(screen.getByRole('radio', { name: /Self-draw/ }));
    await user.click(screen.getByRole('radio', { name: '2 tai' }));

    const payout = payoutRegion();
    expect(within(payout).getByText('$6.00')).toBeInTheDocument();
    const opponents = within(payout).getByRole('listitem', { name: /Each opponent/ });
    expect(within(opponents).getByText('-$2.00')).toBeInTheDocument();
  });
});

describe('The app shell', () => {
  it('keeps your hand, seat and Quick tai choice while you visit Table settings and come back', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    const picker = () => screen.getByRole('region', { name: 'Add a Tile (牌)' });

    await user.click(within(picker()).getByRole('button', { name: /^Add 5 Circles/ }));
    await user.click(within(screen.getByRole('radiogroup', { name: 'Your seat' })).getByRole('radio', { name: 'West' }));
    await user.click(screen.getByRole('tab', { name: 'Quick tai' }));
    await user.click(screen.getByRole('radio', { name: '5 tai' }));

    await user.click(screen.getByRole('button', { name: /Stakes/ }));
    expect(screen.getByRole('heading', { level: 1, name: 'Table settings' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Stakes/ }));

    expect(screen.getByRole('radio', { name: '5 tai' })).toBeChecked();
    await user.click(screen.getByRole('tab', { name: 'Build hand' }));
    expect(within(screen.getByRole('region', { name: /Your hand/ })).getByRole('status')).toHaveTextContent('1 / 14');
    expect(within(screen.getByRole('radiogroup', { name: 'Your seat' })).getByRole('radio', { name: 'West' })).toBeChecked();
  });

  it('shows the stakes amount beside a settings gear in the nav bar, with a tooltip', () => {
    render(<App storage={createMemoryStorage()} />);

    const button = screen.getByRole('button', { name: /Stakes 50¢ \/ \$1/ });
    expect(button).toHaveTextContent('50¢ / $1');
    expect(button).toHaveAttribute('title', 'Stakes & house rules');
  });
});

const HOUR = 60 * 60 * 1000;
const open = () => render(<App storage={createMemoryStorage()} />);
const roundCoin = () => screen.getByRole('button', { name: /^Round wind:/ });
const setVisibility = (state: 'hidden' | 'visible') => {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  act(() => void document.dispatchEvent(new Event('visibilitychange')));
};

/** Pick the South round, put the app in the background, and come back this much later */
async function awayFor(ms: number) {
  const user = userEvent.setup();
  let now = Date.UTC(2026, 11, 10, 20);
  vi.spyOn(Date, 'now').mockImplementation(() => now);
  render(<App storage={createMemoryStorage()} />);
  await user.click(roundCoin());
  setVisibility('hidden');
  now += ms;
  setVisibility('visible');
}

describe('Coming back to the app', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete (document as { visibilityState?: string }).visibilityState;
  });

  it('keeps the round after a short break', async () => {
    await awayFor(HOUR);
    expect(roundCoin()).toHaveAccessibleName('Round wind: South. Change round');
  });

  it('starts a new game at the East round after 6 hours, even though the page stayed open', async () => {
    await awayFor(7 * HOUR);
    expect(roundCoin()).toHaveAccessibleName('Round wind: East. Change round');
  });

  it.each([
    [7, 'East', '0 / 14'],
    [1, 'West', '1 / 14'],
  ])('after %s hours in the East round, the seat is %s and the hand %s', async (hours, seat, tiles) => {
    const user = userEvent.setup();
    let now = Date.UTC(2026, 11, 10, 20);
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    open();
    const seats = () => within(screen.getByRole('radiogroup', { name: 'Your seat' }));
    await user.click(seats().getByRole('radio', { name: 'West' }));
    await user.click(screen.getByRole('button', { name: 'Add 5 Circles' }));

    setVisibility('hidden');
    now += hours * HOUR;
    setVisibility('visible');

    expect(seats().getByRole('radio', { name: seat })).toBeChecked();
    expect(within(screen.getByRole('region', { name: 'Your hand' })).getByRole('status')).toHaveTextContent(tiles);
  });

  it('counts the time from when you left, not from when you last changed a setting', async () => {
    const user = userEvent.setup();
    let now = Date.UTC(2026, 11, 10, 12);
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    render(<App storage={createMemoryStorage()} />);
    await user.click(roundCoin());

    now += 8 * HOUR; // a long game, nothing changed since
    setVisibility('hidden');
    now += HOUR;
    setVisibility('visible');

    expect(roundCoin()).toHaveAccessibleName('Round wind: South. Change round');
  });
});

describe('the page fading in', () => {
  afterEach(() => vi.useRealTimers());

  it('does not happen again when the entrance finishes, which showed as a blink', () => {
    vi.useFakeTimers();
    const { container } = open();

    act(() => void vi.advanceTimersByTime(5000));

    expect(container.querySelector('.tab-rise')).toBeNull();
  });

  it('happens on changing tab', async () => {
    const user = userEvent.setup();
    const { container } = open();

    await user.click(screen.getByRole('button', { name: 'Guide' }));

    expect(container.querySelector('.tab-rise')).not.toBeNull();
  });
});

describe('the first load', () => {
  afterEach(() => vi.useRealTimers());

  it('is marked while the page makes its entrance, then settles', () => {
    vi.useFakeTimers();
    const { container } = open();
    expect(container.querySelector('[data-first-load]')).not.toBeNull();

    act(() => vi.advanceTimersByTime(2000));

    expect(container.querySelector('[data-first-load]')).toBeNull();
  });
});

describe('Another open copy of the app changed the settings', () => {
  afterEach(() => {
    delete (document as { visibilityState?: string }).visibilityState;
  });

  /** What a second tab does when its stakes are changed: the same storage, written by someone else */
  const otherTabPicksBiggerStakes = (storage: SettingsStorage) =>
    saveDeviceSettings(storage, { ...loadDeviceSettings(storage), stakesId: 'p2.00' });

  it('leaving this one does not write its older settings over the newer ones', () => {
    const storage = createMemoryStorage();
    render(<App storage={storage} />);
    otherTabPicksBiggerStakes(storage);

    setVisibility('hidden');

    expect(loadDeviceSettings(storage).stakesId).toBe('p2.00');
  });

  it('coming back to this one shows the newer settings', () => {
    const storage = createMemoryStorage();
    render(<App storage={storage} />);
    setVisibility('hidden');
    otherTabPicksBiggerStakes(storage);

    setVisibility('visible');

    expect(screen.getByRole('button', { name: /Stakes \$2 \/ \$4/ })).toBeInTheDocument();
  });
});
