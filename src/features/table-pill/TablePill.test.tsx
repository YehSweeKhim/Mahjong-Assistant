import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTiles, type User } from '@/test/test-utils';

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

// jsdom has no layout, so it cannot say what is on screen: this stands in for the browser's observer
let observers: ((onScreen: boolean) => void)[] = [];
class FakeIntersectionObserver {
  constructor(callback: IntersectionObserverCallback) {
    observers.push((onScreen) =>
      callback([{ isIntersecting: onScreen } as IntersectionObserverEntry], this as unknown as IntersectionObserver),
    );
  }
  observe() {}
  unobserve() {}
  disconnect() {}
}
const scrollThePayout = (where: 'away' | 'into view') => act(() => observers.forEach((notify) => notify(where === 'into view')));

beforeEach(() => {
  observers = [];
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
});
afterEach(() => vi.unstubAllGlobals());

const open = () => render(<App storage={createMemoryStorage()} />);
const pill = () => screen.getByRole('group', { name: 'Table' });
const seatPart = () => within(pill()).getByRole('button', { name: /^Your seat:/ });
const roundPart = () => within(pill()).getByRole('button', { name: /^Round:/ });
const winPart = () => within(pill()).getByRole('button', { name: /^Won by/ });
const payoutPart = () => within(pill()).queryByRole('button', { name: /Go to the payout/ });
const goTo = (user: User, page: 'Calculate' | 'Guide') => user.click(screen.getByRole('button', { name: page }));

describe('The table pill', () => {
  it('shows the seat, the round and, once the hand is complete, how you won', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, TWO_DRAGON_PONGS);

    expect(seatPart()).toHaveAccessibleName('Your seat: East. Go to the compass');
    expect(roundPart()).toHaveAccessibleName('Round: East. Go to the compass');
    expect(winPart()).toHaveAccessibleName('Won by Discard. Go to how you won');
    expect(winPart()).toHaveTextContent('Discard');
    expect(screen.getByRole('banner')).toContainElement(pill());
  });

  it('says which coin is your seat and which is the round', () => {
    open();

    expect(screen.getByRole('button', { name: /^Your seat/ })).toHaveTextContent('Your seat');
    expect(screen.getByRole('button', { name: /^Round:/ })).toHaveTextContent('Round');
  });

  it('follows the seat, the round and the win method', async () => {
    const user = userEvent.setup();
    open();

    await user.click(within(screen.getByRole('radiogroup', { name: 'Your seat' })).getByRole('radio', { name: 'South' }));
    await user.click(screen.getByRole('button', { name: /^Round wind: East/ }));
    await addTiles(user, TWO_DRAGON_PONGS);
    await user.click(screen.getByRole('radio', { name: /Self-draw/ }));

    expect(seatPart()).toHaveAccessibleName(/South/);
    expect(roundPart()).toHaveAccessibleName(/South/);
    expect(winPart()).toHaveTextContent('Self-draw');
  });

  it('keeps the names in tooltips for narrow screens', () => {
    open();

    expect(seatPart()).toHaveAttribute('title', 'East seat');
    expect(roundPart()).toHaveAttribute('title', 'East round');
  });

  it('has no seat or round coins in Quick tai, which has no Compass', async () => {
    const user = userEvent.setup();
    open();

    await user.click(screen.getByRole('tab', { name: 'Quick tai' }));

    expect(within(pill()).queryByRole('button', { name: /^Your seat:/ })).not.toBeInTheDocument();
    expect(within(pill()).queryByRole('button', { name: /^Round:/ })).not.toBeInTheDocument();
    expect(winPart()).toBeInTheDocument();
  });

  it('belongs to the calculator: not on the Guide or Table settings', async () => {
    const user = userEvent.setup();
    open();

    await goTo(user, 'Guide');
    expect(screen.queryByRole('group', { name: 'Table' })).not.toBeInTheDocument();

    await goTo(user, 'Calculate');
    await user.click(screen.getByRole('button', { name: /Stakes/ }));
    expect(screen.queryByRole('group', { name: 'Table' })).not.toBeInTheDocument();
  });
});

describe('The payout segment', () => {
  it('appears only once the payout card has scrolled off the screen', () => {
    open();
    scrollThePayout('into view');
    expect(payoutPart()).not.toBeInTheDocument();

    scrollThePayout('away');
    expect(payoutPart()).toBeInTheDocument();

    scrollThePayout('into view');
    expect(payoutPart()).not.toBeInTheDocument();
  });

  it('shows how far the hand has got until there is an amount', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, ['1 Characters', '2 Characters', '3 Characters']);
    scrollThePayout('away');

    expect(payoutPart()).toHaveTextContent('3/14');
    expect(payoutPart()).toHaveAccessibleName('3 of 14 tiles. Go to the payout');
  });

  it('shows the amount once the hand wins', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, TWO_DRAGON_PONGS);
    scrollThePayout('away');

    expect(payoutPart()).toHaveTextContent('$4.00');
    expect(payoutPart()).toHaveAccessibleName('You collect $4.00. Go to the payout');
  });

  it('shows the Quick tai amount', async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole('tab', { name: 'Quick tai' }));
    scrollThePayout('away');

    // 3 tai at 50¢ / $1 under Shooter pay
    expect(payoutPart()).toHaveTextContent('$8.00');
  });

  it('counts the room a declared set leaves', async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole('tab', { name: 'Pong' }));
    await user.click(screen.getByRole('button', { name: 'Pong of 5 Circles' }));
    scrollThePayout('away');

    expect(payoutPart()).toHaveTextContent('0/11');
  });
});

describe('Tapping a part of the pill', () => {
  let scrolled: Element[] = [];
  beforeEach(() => {
    scrolled = [];
    Element.prototype.scrollIntoView = function scrollIntoView(this: Element) {
      scrolled.push(this);
    };
  });
  afterEach(() => {
    delete (Element.prototype as Partial<Element>).scrollIntoView;
    vi.useRealTimers();
  });

  it.each([
    ['the seat', () => seatPart(), 'compass'],
    ['the round', () => roundPart(), 'compass'],
    ['the win method', () => winPart(), 'win'],
  ])('%s scrolls to its control and rings it in gold, briefly', (_, part, target) => {
    vi.useFakeTimers();
    open();
    // how you won is on the card only once there is a hand to pay for, which Quick tai always has
    if (target === 'win') fireEvent.click(screen.getByRole('tab', { name: 'Quick tai' }));

    fireEvent.click(part());

    const control = document.querySelector(`[data-pill-target="${target}"]`) as HTMLElement;
    expect(scrolled).toContain(control);
    expect(control).toHaveAttribute('data-ringed');

    act(() => vi.advanceTimersByTime(2000));
    expect(control).not.toHaveAttribute('data-ringed');
  });

  it('the payout scrolls to the payout card', () => {
    open();
    scrollThePayout('away');

    fireEvent.click(payoutPart() as HTMLElement);

    expect(scrolled).toContain(screen.getByRole('region', { name: 'Payout' }));
  });
});

describe('The top bar', () => {
  it('has a shadow only once the page has scrolled under it', () => {
    open();
    const bar = screen.getByRole('banner');
    expect(bar).not.toHaveAttribute('data-scrolled');

    Object.defineProperty(window, 'scrollY', { value: 120, configurable: true });
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(bar).toHaveAttribute('data-scrolled');

    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(bar).not.toHaveAttribute('data-scrolled');
  });
});
