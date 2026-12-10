import { MOTION, targetSelector } from '@/lib/motionTargets';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { addTiles, payoutRegion } from '@/test/test-utils';
import { createMemoryStorage } from '@/test/memoryStorage';
import { App } from '@/App';

const seats = () => screen.getByRole('radiogroup', { name: 'Your seat' });
const roundCoin = () => screen.getByRole('button', { name: /^Round wind: / });

// 1-2-3 characters, 4-5-6 circles, 7-8-9 bamboo, a South wind pong and a red dragon pair
const SOUTH_PONG = [
  '1 Characters',
  '2 Characters',
  '3 Characters',
  '4 Circles',
  '5 Circles',
  '6 Circles',
  '7 Bamboo',
  '8 Bamboo',
  '9 Bamboo',
  'South wind',
  'South wind',
  'South wind',
  'Red dragon',
  'Red dragon',
];

describe('The Compass: seat and round wind', () => {
  it('starts in the East seat in the East round', () => {
    render(<App storage={createMemoryStorage()} />);

    expect(within(seats()).getByRole('radio', { name: 'East' })).toBeChecked();
    expect(roundCoin()).toHaveAccessibleName('Round wind: East. Change round');
  });

  it('tapping a seat medallion sets your seat, and a Pong of your seat wind scores', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);

    await addTiles(user, SOUTH_PONG);
    expect(within(payoutRegion()).getByText(/0 tai/)).toBeInTheDocument();

    await user.click(within(seats()).getByRole('radio', { name: 'South' }));
    expect(within(seats()).getByRole('radio', { name: 'South' })).toBeChecked();
    expect(within(payoutRegion()).getByRole('list', { name: 'How you scored 1 tai' })).toHaveTextContent('Seat Wind (南)');
  });

  it('tapping the centre coin cycles the round, East to South to West to North, and a round wind Pong scores', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await addTiles(user, SOUTH_PONG);

    await user.click(roundCoin());
    expect(roundCoin()).toHaveAccessibleName('Round wind: South. Change round');
    expect(within(payoutRegion()).getByRole('list', { name: 'How you scored 1 tai' })).toHaveTextContent('Round Wind (南)');

    await user.click(roundCoin());
    await user.click(roundCoin());
    expect(roundCoin()).toHaveAccessibleName('Round wind: North. Change round');
    await user.click(roundCoin());
    expect(roundCoin()).toHaveAccessibleName('Round wind: East. Change round');
  });

  it('remembers the round across visits, but the seat resets with the hand', async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    const first = render(<App storage={storage} />);
    await user.click(roundCoin());
    await user.click(within(seats()).getByRole('radio', { name: 'North' }));

    await addTiles(user, ['1 Characters']);
    await user.click(screen.getByRole('button', { name: 'Clear hand' }));
    expect(within(seats()).getByRole('radio', { name: 'East' })).toBeChecked();

    first.unmount();
    render(<App storage={storage} />);
    expect(roundCoin()).toHaveAccessibleName('Round wind: South. Change round');
  });

  it('falls back to the East round when the saved round cannot be read', () => {
    render(<App storage={createMemoryStorage(JSON.stringify({ roundWind: 'middle' }))} />);

    expect(roundCoin()).toHaveAccessibleName('Round wind: East. Change round');
  });

  it('sits in the Your hand panel, and goes with it in Quick tai, which needs no winds', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    expect(screen.getByRole('region', { name: 'Your hand' })).toContainElement(seats());
    // before the tiles, as the winds are set before the hand is scored
    const undo = within(screen.getByRole('region', { name: 'Your hand' })).getByRole('button', { name: 'Undo' });
    expect(undo.compareDocumentPosition(seats()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await user.click(screen.getByRole('tab', { name: 'Quick tai' }));

    expect(screen.queryByRole('radiogroup', { name: 'Your seat' })).not.toBeInTheDocument();
  });

  it('Undo after Clear brings back the tiles and the seat together', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await user.click(within(seats()).getByRole('radio', { name: 'South' }));
    await addTiles(user, SOUTH_PONG);
    expect(within(payoutRegion()).getByRole('list', { name: 'How you scored 1 tai' })).toHaveTextContent('Seat Wind (南)');

    await user.click(screen.getByRole('button', { name: 'Clear hand' }));
    expect(within(seats()).getByRole('radio', { name: 'East' })).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(within(seats()).getByRole('radio', { name: 'South' })).toBeChecked();
    expect(within(payoutRegion()).getByRole('list', { name: 'How you scored 1 tai' })).toHaveTextContent('Seat Wind (南)');
  });
});

describe('Folding the Compass away once it is set (phones)', () => {
  const hide = () => screen.getByRole('button', { name: 'Hide the compass' });
  const show = () => screen.getByRole('button', { name: /^Show the compass/ });
  // jsdom applies no CSS, so look for the class that hides it on a phone
  const foldedAway = () => seats().closest(targetSelector(MOTION.compass))!.classList.contains('max-tablet:hidden');

  it('folds, and says the winds it is set to on the button that brings it back', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await user.click(within(seats()).getByRole('radio', { name: 'South' }));
    expect(hide()).toHaveAttribute('aria-expanded', 'true');

    await user.click(hide());

    expect(foldedAway()).toBe(true);
    expect(show()).toHaveAccessibleName('Show the compass. Your seat: South, round: East');
    expect(show()).toHaveAttribute('aria-expanded', 'false');

    await user.click(show());
    expect(foldedAway()).toBe(false);
  });

  it('unfolds when its winds are tapped in the top bar', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await user.click(hide());

    await user.click(screen.getByRole('button', { name: /^Your seat: East\. Go to/ }));

    expect(foldedAway()).toBe(false);
  });

  it('unfolds on Clear, which starts a new hand with the seat to set again', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await addTiles(user, ['1 Characters']);
    await user.click(hide());

    await user.click(screen.getByRole('button', { name: 'Clear hand' }));

    expect(foldedAway()).toBe(false);
  });
});
