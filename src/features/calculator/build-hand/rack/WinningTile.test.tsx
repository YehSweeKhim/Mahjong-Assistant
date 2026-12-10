import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTile, addTiles } from '@/test/test-utils';

const HAND = [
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

const open = () => render(<App storage={createMemoryStorage()} />);
const rack = () => screen.getByRole('region', { name: 'Your hand' });
const seals = () => within(rack()).queryAllByText('胡');
const winning = () => within(rack()).queryAllByRole('button', { name: /, winning tile$/ });

describe('A declared set goes into the tray, so adding one moves nothing on the page', () => {
  const cell = (name: RegExp) => within(rack()).getByRole('button', { name });

  it.each([
    ['Pong', 'Pong of Red dragon'],
    ['Gang', 'Gang of Red dragon'],
  ])('a %s sits among the tiles, in the room of the three slots it takes', async (mode, label) => {
    const user = userEvent.setup();
    open();
    await addTile(user, '1 Characters');
    await user.click(screen.getByRole('tab', { name: mode }));

    await user.click(screen.getByRole('button', { name: label }));

    const set = within(rack()).getByRole('group', { name: new RegExp(`^${mode} of`) });
    expect(set.parentElement).toBe(cell(/^Remove 1 Characters$/).closest('[data-flip-id]')!.parentElement);
    // a gang's fourth tile is tucked in, as it only costs the hand three
    expect(set).toHaveClass('col-span-3');
  });
});

describe('The order of the panels', () => {
  it('puts Add tiles, used for every tile, above the flowers and animals', () => {
    open();

    const add = screen.getByRole('region', { name: 'Add a Tile (牌)' });
    const flowers = screen.getByRole('region', { name: 'Flowers & animals' });

    expect(add.compareDocumentPosition(flowers) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe('The winning tile (胡) is marked only on a complete hand', () => {
  it('is not marked while tiles are still missing', async () => {
    const user = userEvent.setup();
    open();

    await addTiles(user, HAND.slice(0, 13));

    expect(seals()).toHaveLength(0);
    expect(winning()).toHaveLength(0);
    // nothing to pick yet, so tapping a tile does not pick it
    expect(within(rack()).queryByRole('button', { name: /Make this the winning tile/ })).not.toBeInTheDocument();
  });

  it('lands on the last tile as the hand completes', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, HAND.slice(0, 13));

    await addTile(user, 'Green dragon');

    expect(winning()).toHaveLength(1);
    expect(winning()[0]).toHaveAccessibleName('Green dragon, winning tile');
  });

  it('while tiles are missing, tapping a tile itself removes it', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, HAND.slice(0, 3));
    const tile = within(rack()).getByRole('button', { name: 'Remove 2 Characters' });
    // the whole tile is the button, not just the small × on its corner
    expect(tile.querySelector('.tile')).not.toBeNull();

    await user.click(tile);

    expect(within(rack()).getByRole('status')).toHaveTextContent('2 / 14');
    expect(within(rack()).queryByRole('button', { name: 'Remove 2 Characters' })).not.toBeInTheDocument();
  });

  it('shows the same × on a declared set as on a single tile', async () => {
    const user = userEvent.setup();
    open();
    await addTile(user, '1 Characters');
    await user.click(screen.getByRole('tab', { name: 'Pong' }));
    await user.click(screen.getByRole('button', { name: 'Pong of Red dragon' }));

    const marks = within(rack()).getAllByText('×');

    // one on the loose tile, and one on each tile of the set, all alike
    expect(marks).toHaveLength(4);
    expect(new Set(marks.map((mark) => mark.className)).size).toBe(1);
    // sets come first in the tray
    expect(within(rack()).getByRole('group', { name: /^Pong of/ })).toContainElement(marks[0]!);
  });

  it('can then be moved to another tile', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, HAND);

    await user.click(within(rack()).getByRole('button', { name: '5 Circles. Make this the winning tile' }));

    expect(winning()[0]).toHaveAccessibleName('5 Circles, winning tile');
  });

  it('goes away again when a tile is removed', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, HAND);

    await user.click(within(rack()).getByRole('button', { name: 'Remove 5 Circles' }));

    expect(seals()).toHaveLength(0);
    expect(winning()).toHaveLength(0);
  });

  it('counts a hand with a declared set as complete at 11 tiles', async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole('tab', { name: 'Pong' }));
    await user.click(screen.getByRole('button', { name: 'Pong of Red dragon' }));
    await user.click(screen.getByRole('tab', { name: 'Tile' }));

    await addTiles(user, [
      '1 Characters',
      '2 Characters',
      '3 Characters',
      '4 Circles',
      '5 Circles',
      '6 Circles',
      '7 Bamboo',
      '8 Bamboo',
      '9 Bamboo',
      'Green dragon',
    ]);
    expect(winning()).toHaveLength(0);
    await addTile(user, 'Green dragon');

    expect(winning()).toHaveLength(1);
  });
});
