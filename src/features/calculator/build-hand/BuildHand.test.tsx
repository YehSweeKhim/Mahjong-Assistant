import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { addTile, payoutRegion, queryPayoutAmount } from '@/test/test-utils';
import { createMemoryStorage } from '@/test/memoryStorage';
import { App } from '@/App';

const picker = () => screen.getByRole('region', { name: 'Add a Tile (牌)' });
const hand = () => screen.getByRole('region', { name: /Your hand/ });
const rackTiles = () => within(hand()).queryAllByRole('button', { name: /winning tile/ });
const count = () => within(hand()).getByRole('status').textContent;
const winningTile = () => within(hand()).getByRole('button', { name: /, winning tile$/ });

const FOURTEEN = [
  '1 Characters',
  '2 Characters',
  '3 Characters',
  '4 Circles',
  '5 Circles',
  '6 Circles',
  '7 Bamboo',
  '8 Bamboo',
  '9 Bamboo',
  'East wind',
  'East wind',
  'East wind',
  'Red dragon',
  'Red dragon',
];

describe('Tap-to-Build Hand: picker and rack', () => {
  it('opens in Build hand with an empty rack, and the payout card asks for the hand instead of showing a Quick tai result', () => {
    render(<App storage={createMemoryStorage()} />);

    expect(screen.getByRole('tab', { name: 'Build hand' })).toHaveAttribute('aria-selected', 'true');
    expect(count()).toBe('0 / 14');
    expect(within(payoutRegion()).getByText('14 to go')).toBeInTheDocument();
    // nothing tapped in yet, so the card says how to start
    expect(within(payoutRegion()).getByText('Add your 14 tiles to see how much you win.')).toBeInTheDocument();
    expect(queryPayoutAmount()).not.toBeInTheDocument();
  });

  it('offers four labelled rows of tiles: characters, circles, bamboos, winds and dragons', () => {
    render(<App storage={createMemoryStorage()} />);

    for (const [row, count] of [
      ['Characters', 9],
      ['Circles', 9],
      ['Bamboos', 9],
      ['Winds & dragons', 7],
    ] as const) {
      expect(within(within(picker()).getByRole('group', { name: row })).getAllByRole('button')).toHaveLength(count);
    }
  });

  it('adding 14 tiles fills the rack in order and then stops taking tiles', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);

    await addTile(user, '9 Bamboo');
    expect(count()).toBe('1 / 14');
    expect(within(payoutRegion()).getByText('13 to go')).toBeInTheDocument();

    for (const name of FOURTEEN.filter((n) => n !== '9 Bamboo')) await addTile(user, name);

    expect(count()).toBe('14 / 14');
    expect(rackTiles().map((b) => b.getAttribute('aria-label')?.split(/[,.]/)[0])).toEqual(FOURTEEN);
    expect(within(picker()).getByRole('button', { name: /^Add 9 Circles/ })).toBeDisabled();
    expect(within(payoutRegion()).queryByText(/to go/)).not.toBeInTheDocument();
  });

  it('puts no number on a used tile, which read like a count of tiles added, and disables it at 4 copies', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);

    await addTile(user, 'Green dragon');
    expect(within(picker()).getByRole('button', { name: 'Add Green dragon, 3 left' })).toBeEnabled();
    expect(within(picker()).getByRole('button', { name: 'Add Green dragon, 3 left' })).toHaveTextContent('');
    await addTile(user, 'Green dragon');
    await addTile(user, 'Green dragon');
    await addTile(user, 'Green dragon');

    expect(within(picker()).getByRole('button', { name: 'Add Green dragon, 0 left' })).toBeDisabled();
  });

  it('the tile that completes the hand is the winning tile, and tapping another rack tile moves it', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    for (const name of FOURTEEN) await addTile(user, name);

    expect(winningTile()).toHaveAccessibleName('Red dragon, winning tile');

    await user.click(within(hand()).getByRole('button', { name: '5 Circles. Make this the winning tile' }));
    expect(winningTile()).toHaveAccessibleName('5 Circles, winning tile');
  });

  it('removes a tile, undoes the last change, and Clear empties the hand but keeps the table settings', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage(JSON.stringify({ stakesId: 'p1.00' }))} />);
    await addTile(user, '1 Characters');
    await addTile(user, '2 Characters');
    await addTile(user, '3 Characters');

    await user.click(within(hand()).getByRole('button', { name: 'Remove 2 Characters' }));
    expect(count()).toBe('2 / 14');

    await user.click(within(hand()).getByRole('button', { name: 'Undo' }));
    expect(count()).toBe('3 / 14');
    expect(within(hand()).getByRole('button', { name: 'Remove 2 Characters' })).toBeInTheDocument();

    await user.click(within(hand()).getByRole('button', { name: 'Clear hand' }));
    expect(count()).toBe('0 / 14');
    expect(screen.getByRole('button', { name: /Stakes \$1 \/ \$2/ })).toBeInTheDocument();

    // Clear can be undone too
    await user.click(within(hand()).getByRole('button', { name: 'Undo' }));
    expect(count()).toBe('3 / 14');
  });
});
