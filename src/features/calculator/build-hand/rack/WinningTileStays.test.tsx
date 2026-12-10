import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTiles } from '@/test/test-utils';

const rack = () => screen.getByRole('region', { name: 'Your hand' });
/** The hand's tiles in the order they are shown, by name */
const shown = () =>
  within(rack())
    .getAllByRole('button', { name: /(, winning tile|Make this the winning tile)$/ })
    .map((tile) => tile.getAttribute('aria-label')!.split(/ in |, winning tile|\. Make/)[0]!);

// A Ping Hu: it only counts on some winning tiles, so the hand goes between a win and not a win as you try them
const HAND = ['2 Characters', '3 Characters', '4 Characters', '4 Circles', '5 Circles', '6 Circles', '6 Bamboo', '7 Bamboo', '8 Bamboo'];
const REST = ['3 Bamboo', '4 Bamboo', '5 Bamboo', '5 Circles', '5 Circles'];

describe('胡 goes on the tile you tap, and the tiles stay where they are', () => {
  it('whichever tile you pick, win or not', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await addTiles(user, [...HAND, ...REST]);
    const order = shown();

    for (let at = 0; at < order.length; at++) {
      const tile = within(rack()).getAllByRole('button', { name: /(, winning tile|Make this the winning tile)$/ })[at]!;
      await user.click(tile);

      expect(shown()).toEqual(order);
      const tiles = within(rack()).getAllByRole('button', { name: /(, winning tile|Make this the winning tile)$/ });
      expect(tiles[at]).toHaveAttribute('aria-pressed', 'true');
    }
  });

  it('even when the tile comes out of a declared Chi', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await user.click(screen.getByRole('tab', { name: 'Chi' }));
    await user.click(screen.getAllByRole('button', { name: 'Chi 4-5-6 Circles' })[0]!);
    await user.click(screen.getByRole('tab', { name: 'Tile' }));
    await addTiles(user, ['2 Characters', '3 Characters', '4 Characters', '6 Bamboo', '7 Bamboo', '8 Bamboo']);
    await addTiles(user, ['3 Bamboo', '4 Bamboo', '5 Bamboo', '9 Circles', '9 Circles']);
    const order = shown();
    const at = order.indexOf('5 Circles');

    await user.click(within(rack()).getByRole('button', { name: /^5 Circles in Chi/ }));

    expect(shown()).toEqual(order);
    expect(within(rack()).getByRole('button', { name: '5 Circles, winning tile' })).toBe(
      within(rack()).getAllByRole('button', { name: /(, winning tile|Make this the winning tile)$/ })[at],
    );
  });
});
