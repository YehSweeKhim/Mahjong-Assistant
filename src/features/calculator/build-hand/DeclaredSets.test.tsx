import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTiles, payoutAmount, payoutRegion, type User } from '@/test/test-utils';

const open = () => render(<App storage={createMemoryStorage()} />);
const picker = () => screen.getByRole('region', { name: /^Add (tiles|a )/ });
const rack = () => screen.getByRole('region', { name: 'Your hand' });
const chooseMode = (user: User, name: string) => user.click(within(picker()).getByRole('tab', { name }));
/** Tap a tile in the picker in whatever mode it is in, by the name of its button */
const tap = (user: User, name: RegExp | string) =>
  user.click(within(picker()).getByRole('button', { name: typeof name === 'string' ? new RegExp(`^${name}\\b`) : name }));
const count = () => within(rack()).getByRole('status').textContent;

describe('Declared sets: the picker modes', () => {
  it('starts adding single tiles, with the five modes in a row', () => {
    open();

    const modes = within(picker())
      .getAllByRole('tab')
      .map((t) => t.textContent);
    expect(modes).toEqual(['牌Tile', '吃Chi', '碰Pong', '杠Gang', '暗杠Concealed GangHidden']);
    // the characters are for the eye only: each tab is still called by its word
    expect(within(picker()).getByRole('tab', { name: 'Concealed Gang' })).toBeInTheDocument();
    expect(within(picker()).getByRole('tab', { name: 'Tile' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('region', { name: 'Add a Tile (牌)' })).toBeInTheDocument();
  });

  it.each([
    ['Chi', 'Add a Chi (吃)'],
    ['Pong', 'Add a Pong (碰)'],
    ['Gang', 'Add a Gang (杠)'],
    ['Concealed Gang', 'Add a Concealed Gang (暗杠)'],
  ])('%s mode changes the heading to "%s"', async (mode, heading) => {
    const user = userEvent.setup();
    open();

    await chooseMode(user, mode);

    expect(screen.getByRole('region', { name: heading })).toBeInTheDocument();
  });

  it('keeps the mode selected after a set is added', async () => {
    const user = userEvent.setup();
    open();
    await chooseMode(user, 'Pong');

    await tap(user, 'Pong of 5 Circles');
    await tap(user, 'Pong of 6 Circles');

    expect(within(picker()).getByRole('tab', { name: 'Pong' })).toHaveAttribute('aria-selected', 'true');
    expect(within(rack()).getAllByRole('group', { name: /^Pong of/ })).toHaveLength(2);
  });
});

describe('Declared sets: adding them', () => {
  it('a Chi lands in the rack as a cluster named for its run, and takes 3 off the tiles to go', async () => {
    const user = userEvent.setup();
    open();
    await chooseMode(user, 'Chi');

    await tap(user, 'Chi 3-4-5 Circles');

    expect(within(rack()).getByRole('group', { name: 'Chi 3-4-5 Circles' })).toBeInTheDocument();
    expect(count()).toBe('0 / 11');
    expect(within(payoutRegion()).getByText('11 to go')).toBeInTheDocument();
  });

  it('an 8 or a 9 makes 7-8-9', async () => {
    const user = userEvent.setup();
    open();
    await chooseMode(user, 'Chi');

    // the 7, the 8 and the 9 all make 7-8-9, and each button is named for the run it makes
    const sevenEightNine = within(picker()).getAllByRole('button', { name: 'Chi 7-8-9 Bamboo' });
    expect(sevenEightNine).toHaveLength(3);

    await user.click(sevenEightNine[2] as HTMLElement); // the 9

    expect(within(rack()).getByRole('group', { name: 'Chi 7-8-9 Bamboo' })).toBeInTheDocument();
  });

  it('winds and dragons are disabled in Chi mode, and any tile can be a Pong', async () => {
    const user = userEvent.setup();
    open();
    await chooseMode(user, 'Chi');
    expect(within(picker()).getByRole('button', { name: /East wind/ })).toBeDisabled();
    expect(within(picker()).getByRole('button', { name: /Red dragon/ })).toBeDisabled();

    await chooseMode(user, 'Pong');
    expect(within(picker()).getByRole('button', { name: /East wind/ })).toBeEnabled();
  });

  it.each([
    ['Pong', 'Pong of East wind'],
    ['Gang', 'Gang of East wind'],
    ['Concealed Gang', 'Concealed Gang of East wind'],
  ])('%s: a tap declares it, and every set takes 3 off the concealed tiles, a Gang included', async (mode, tile) => {
    const user = userEvent.setup();
    open();
    await chooseMode(user, mode);

    await tap(user, tile);

    expect(within(rack()).getByRole('group', { name: tile })).toBeInTheDocument();
    expect(count()).toBe('0 / 11');
  });
});

describe('Declared sets: previews instead of instructions', () => {
  it('in Chi mode the three tiles the run would add lift', async () => {
    const user = userEvent.setup();
    open();
    await chooseMode(user, 'Chi');

    await user.hover(within(picker()).getAllByRole('button', { name: 'Chi 3-4-5 Circles' })[0] as HTMLElement);

    const lifted = within(picker())
      .getAllByRole('button')
      .filter((b) => b.getAttribute('data-lifted') === 'true');
    // the 3, 4 and 5 are the tiles a 3-4-5 adds; the buttons are named for the runs they would start
    expect(lifted.map((b) => b.getAttribute('aria-label'))).toEqual(['Chi 3-4-5 Circles', 'Chi 4-5-6 Circles', 'Chi 5-6-7 Circles']);
  });

  it('in Pong mode the tile shows ×3, and in Gang and Concealed Gang modes ×4', async () => {
    const user = userEvent.setup();
    open();
    await chooseMode(user, 'Pong');
    await user.hover(within(picker()).getByRole('button', { name: 'Pong of 5 Circles' }));
    expect(within(picker()).getByText('×3')).toBeInTheDocument();

    await chooseMode(user, 'Gang');
    await user.hover(within(picker()).getByRole('button', { name: 'Gang of 5 Circles' }));
    expect(within(picker()).getByText('×4')).toBeInTheDocument();

    await chooseMode(user, 'Concealed Gang');
    await user.hover(within(picker()).getByRole('button', { name: 'Concealed Gang of 5 Circles' }));
    expect(within(picker()).getByText('×4')).toBeInTheDocument();
  });
});

describe('Declared sets: tile limits', () => {
  it('count the tiles in sets towards the four of a tile', async () => {
    const user = userEvent.setup();
    open();
    await chooseMode(user, 'Pong');
    await tap(user, 'Pong of 5 Circles');
    await chooseMode(user, 'Tile');

    // one copy left, shown on the tile as in the rack
    expect(within(picker()).getByRole('button', { name: 'Add 5 Circles, 1 left' })).toBeEnabled();
    await tap(user, 'Add 5 Circles');
    expect(within(picker()).getByRole('button', { name: 'Add 5 Circles, 0 left' })).toBeDisabled();
  });

  it('refuse a Gang when fewer than four copies are left, and a Pong when fewer than three', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, ['5 Circles', '5 Circles']);
    await chooseMode(user, 'Gang');
    expect(within(picker()).getByRole('button', { name: 'Gang of 5 Circles' })).toBeDisabled();

    await chooseMode(user, 'Pong');
    expect(within(picker()).getByRole('button', { name: 'Pong of 5 Circles' })).toBeDisabled();
  });

  it('stop at four sets', async () => {
    const user = userEvent.setup();
    open();
    await chooseMode(user, 'Pong');
    for (const tile of ['1 Characters', '2 Characters', '3 Characters', '4 Characters']) await tap(user, `Pong of ${tile}`);

    expect(within(rack()).getAllByRole('group', { name: /^Pong of/ })).toHaveLength(4);
    expect(within(picker()).getByRole('button', { name: 'Pong of 5 Characters' })).toBeDisabled();
    expect(count()).toBe('0 / 2');
  });
});

describe('Declared sets: scoring the hand', () => {
  // 11 concealed tiles: three runs and a pair of green dragons
  const ELEVEN = [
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
    'Green dragon',
  ];

  it('a declared Pong plus 11 concealed tiles scores the Pong: a red dragon Pong is 1 tai', async () => {
    const user = userEvent.setup();
    open();
    await chooseMode(user, 'Pong');
    await tap(user, 'Pong of Red dragon');
    await chooseMode(user, 'Tile');

    await addTiles(user, ELEVEN);

    // 1 tai at 50¢ / $1 under Shooter pay
    expect(payoutAmount()).toBe('$2.00');
    const scored = within(payoutRegion()).getByRole('list', { name: 'How you scored 1 tai' });
    expect(
      within(scored)
        .getAllByRole('listitem')
        .map((li) => li.textContent?.replace('Why?', '')),
    ).toEqual(['Dragon Pong (中)+1 tai']);
  });

  it('a concealed Gang pays 2x from each opponent, itemised beside the hand and counted in the total', async () => {
    const user = userEvent.setup();
    open();
    await chooseMode(user, 'Concealed Gang');
    await tap(user, 'Concealed Gang of Red dragon');
    await chooseMode(user, 'Tile');
    await addTiles(user, ELEVEN);

    const receipt = within(payoutRegion()).getByRole('group', { name: /Instant payouts/ });
    expect(within(receipt).getByRole('listitem', { name: 'Concealed Gang (暗杠) × 1: +$3.00' })).toBeInTheDocument();
    // $2 for the hand and $3 from the gang
    expect(payoutAmount()).toBe('$5.00');
  });

  it('an exposed Gang pays x from each opponent', async () => {
    const user = userEvent.setup();
    open();
    await chooseMode(user, 'Gang');
    await tap(user, 'Gang of Red dragon');
    await chooseMode(user, 'Tile');
    await addTiles(user, ELEVEN);

    const receipt = within(payoutRegion()).getByRole('group', { name: /Instant payouts/ });
    expect(within(receipt).getByRole('listitem', { name: 'Exposed Gang (明杠) × 1: +$1.50' })).toBeInTheDocument();
  });

  it('suggests the Gang buttons when four of one tile are tapped in as single tiles and the hand is not a win', async () => {
    const user = userEvent.setup();
    open();

    await addTiles(user, [
      '5 Circles',
      '5 Circles',
      '5 Circles',
      '5 Circles',
      '1 Characters',
      '2 Characters',
      '3 Characters',
      '7 Bamboo',
      '8 Bamboo',
      '9 Bamboo',
      'Green dragon',
      'Green dragon',
      'West wind',
      'West wind',
    ]);

    expect(within(payoutRegion()).getByText(/Gang or Concealed Gang/)).toBeInTheDocument();
  });
});

describe('Declared sets: Undo and Clear', () => {
  it('Undo takes back the last set, and Clear removes them all', async () => {
    const user = userEvent.setup();
    open();
    await chooseMode(user, 'Pong');
    await tap(user, 'Pong of 5 Circles');
    await tap(user, 'Pong of 6 Circles');

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(within(rack()).getAllByRole('group', { name: /^Pong of/ })).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Clear hand' }));
    expect(within(rack()).queryByRole('group', { name: /^Pong of/ })).not.toBeInTheDocument();
    expect(count()).toBe('0 / 14');
  });
});
