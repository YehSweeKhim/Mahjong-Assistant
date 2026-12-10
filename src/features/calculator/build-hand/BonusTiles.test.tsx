import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTiles, payoutAmount, payoutRegion, type User } from '@/test/test-utils';

// Two dragon pongs: 2 tai on their own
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
// 0 tai on their own for an East seat in the East round: a chicken hand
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

const bonusRow = () => screen.getByRole('region', { name: 'Flowers & animals' });
const bonusTile = (name: string) => within(bonusRow()).getByRole('button', { name: new RegExp(`^${name}\\b`) });
const hold = async (user: User, names: string[]) => {
  for (const name of names) await user.click(bonusTile(name));
};
const open = () => render(<App storage={createMemoryStorage()} />);
const scoredLines = (tai: number) =>
  within(within(payoutRegion()).getByRole('list', { name: `How you scored ${tai} tai` }))
    .getAllByRole('listitem')
    .map((li) => li.textContent?.replace('Why?', ''));

describe('Flowers and animals', () => {
  it('shows all 12 bonus tiles in a row under the hand, none held to start', () => {
    open();

    const tiles = within(bonusRow()).getAllByRole('button');
    expect(tiles).toHaveLength(12);
    expect(tiles.every((t) => t.getAttribute('aria-pressed') === 'false')).toBe(true);
  });

  it('marks the tiles that score for your seat, and moves the marks when you change seat', async () => {
    const user = userEvent.setup();
    open();

    // East: flowers numbered 1, and every animal
    expect(bonusTile('Red 1')).toHaveAccessibleName(/scores for you/);
    expect(bonusTile('Blue 1')).toHaveAccessibleName(/scores for you/);
    expect(bonusTile('Red 2')).not.toHaveAccessibleName(/scores for you/);
    expect(bonusTile('Cat')).toHaveAccessibleName(/scores for you/);

    await user.click(within(screen.getByRole('radiogroup', { name: 'Your seat' })).getByRole('radio', { name: 'South' }));

    expect(bonusTile('Red 1')).not.toHaveAccessibleName(/scores for you/);
    expect(bonusTile('Red 2')).toHaveAccessibleName(/scores for you/);
    expect(within(bonusRow()).getByText('Scores for you')).toBeInTheDocument();
  });

  it('a tap holds a tile and another tap lets it go', async () => {
    const user = userEvent.setup();
    open();

    await user.click(bonusTile('Cat'));
    expect(bonusTile('Cat')).toHaveAttribute('aria-pressed', 'true');
    await user.click(bonusTile('Cat'));
    expect(bonusTile('Cat')).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('Scoring with bonus tiles', () => {
  it('adds each animal as +1 tai to the hand and lists it in how you scored', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, TWO_DRAGON_PONGS);
    await hold(user, ['Cat']);

    // 2 + 1 = 3 tai at 50¢ / $1 under Shooter pay
    expect(payoutAmount()).toBe('$8.00');
    expect(scoredLines(3)).toEqual(['Dragon Pong (中)+1 tai', 'Dragon Pong (發)+1 tai', 'Cat+1 tai']);
  });

  it("your seat's flower is +1 tai, and a chicken hand with it becomes a win", async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, CHICKEN_HAND);
    expect(within(payoutRegion()).getByText('Not a win yet')).toBeInTheDocument();

    await hold(user, ['Red 1']); // East seat, so a 1 is your flower

    expect(payoutAmount()).toBe('$2.00');
    expect(scoredLines(1)).toEqual(['Your Flower (Red 1)+1 tai']);
  });

  it('a flower for another seat scores nothing, and a chicken hand stays not a win', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, CHICKEN_HAND);
    await hold(user, ['Red 3']);

    expect(within(payoutRegion()).getByText('Not a win yet')).toBeInTheDocument();
  });

  it('all 8 flowers win at the Max tai without any hand', async () => {
    const user = userEvent.setup();
    open();

    await hold(user, ['Red 1', 'Red 2', 'Red 3', 'Red 4', 'Blue 1', 'Blue 2', 'Blue 3', 'Blue 4']);

    // 5 tai (the default Max tai) at 50¢ / $1 under Shooter pay is $32, plus $12 of flower payouts counted in
    // (four pairs, one yours and three from one player each, and two sets)
    expect(payoutAmount()).toBe('$44.00');
    expect(scoredLines(5)).toEqual(['Eight Flowers (八花)+5 tai']);
  });

  it('7 flowers win only when the 8th was robbed, which a switch says', async () => {
    const user = userEvent.setup();
    open();
    await hold(user, ['Red 1', 'Red 2', 'Red 3', 'Red 4', 'Blue 1', 'Blue 2', 'Blue 3']);
    expect(within(payoutRegion()).getByText('14 to go')).toBeInTheDocument();

    await user.click(within(bonusRow()).getByRole('switch', { name: /robbed/i }));

    // $32 for 5 tai plus $8 of flower payouts (three pairs and the red set)
    expect(payoutAmount()).toBe('$40.00');
  });

  it('offers the robbed-flower switch only with 7 flowers held', async () => {
    const user = userEvent.setup();
    open();
    expect(within(bonusRow()).queryByRole('switch', { name: /robbed/i })).not.toBeInTheDocument();

    await hold(user, ['Red 1', 'Red 2', 'Red 3', 'Red 4', 'Blue 1', 'Blue 2']);
    expect(within(bonusRow()).queryByRole('switch', { name: /robbed/i })).not.toBeInTheDocument();
    await hold(user, ['Blue 3']);
    expect(within(bonusRow()).getByRole('switch', { name: /robbed/i })).toBeInTheDocument();
  });
});

describe('Instant payouts from bonus tiles', () => {
  it('Cat + Rat pays 2x from each player, itemised in the receipt, beside the hand', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, TWO_DRAGON_PONGS);
    await hold(user, ['Cat', 'Rat']);

    const receipt = within(payoutRegion()).getByRole('group', { name: /Instant payouts/ });
    expect(receipt).toHaveTextContent('+$3.00');
    const item = within(receipt).getByRole('listitem', { name: 'Cat + Rat: +$3.00' });
    expect(item).toHaveTextContent('$1.00 from each player');
  });

  it("two flowers of another seat's number are paid by that seat's player alone", async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, TWO_DRAGON_PONGS);
    await hold(user, ['Red 3', 'Blue 3']);

    const receipt = within(payoutRegion()).getByRole('group', { name: /Instant payouts/ });
    const item = within(receipt).getByRole('listitem', { name: 'Two flowers numbered 3: +$1.00' });
    expect(item).toHaveTextContent('$1.00 from the West player');
  });

  it('An Yao 2×: a switch says they were held in the starting tiles, and doubles the payouts', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, TWO_DRAGON_PONGS);
    await hold(user, ['Cat', 'Rat']);

    await user.click(within(bonusRow()).getByRole('switch', { name: /starting tiles/i }));

    const receipt = within(payoutRegion()).getByRole('group', { name: /Instant payouts/ });
    expect(within(receipt).getByRole('listitem', { name: 'Cat + Rat (An Yao 暗咬 2×): +$6.00' })).toBeInTheDocument();
  });

  it('offers the An Yao switch only once a bonus tile is held', async () => {
    const user = userEvent.setup();
    open();
    expect(within(bonusRow()).queryByRole('switch', { name: /starting tiles/i })).not.toBeInTheDocument();

    await hold(user, ['Cat']);
    expect(within(bonusRow()).getByRole('switch', { name: /starting tiles/i })).toBeInTheDocument();
  });
});

describe('Undo and Clear with bonus tiles', () => {
  it('Undo lets go of the last held tile, and Clear lets go of them all', async () => {
    const user = userEvent.setup();
    open();
    await hold(user, ['Cat', 'Rat']);

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(bonusTile('Rat')).toHaveAttribute('aria-pressed', 'false');
    expect(bonusTile('Cat')).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'Clear hand' }));
    expect(bonusTile('Cat')).toHaveAttribute('aria-pressed', 'false');
  });
});
