import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTiles, openTableSettings, payoutAmount, payoutRegion, queryPayoutAmount, type User } from '@/test/test-utils';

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
const SEVEN_PAIRS = [
  '1 Characters',
  '1 Characters',
  '3 Characters',
  '3 Characters',
  '5 Circles',
  '5 Circles',
  '7 Circles',
  '7 Circles',
  '9 Bamboo',
  '9 Bamboo',
  '2 Bamboo',
  '2 Bamboo',
  'East wind',
  'East wind',
];
const THIRTEEN_WONDERS = [
  '1 Characters',
  '1 Characters',
  '9 Characters',
  '1 Circles',
  '9 Circles',
  '1 Bamboo \\(bird\\)',
  '9 Bamboo',
  'East wind',
  'South wind',
  'West wind',
  'North wind',
  'Red dragon',
  'Green dragon',
  'White dragon',
];

const open = () => render(<App storage={createMemoryStorage()} />);
const scoredLines = (tai: number) =>
  within(within(payoutRegion()).getByRole('list', { name: `How you scored ${tai} tai` }))
    .getAllByRole('listitem')
    .map((li) => li.textContent?.replace('Why?', ''));
const turn = async (user: User, rule: RegExp) => {
  await openTableSettings(user);
  await user.click(screen.getByRole('switch', { name: rule }));
  await user.click(screen.getByRole('button', { name: /Stakes/ }));
};
const picker = () => screen.getByRole('region', { name: /^Add (tiles|a )/ });
const declare = async (user: User, mode: string, tile: string) => {
  await user.click(within(picker()).getByRole('tab', { name: mode }));
  await user.click(within(picker()).getByRole('button', { name: new RegExp(`^${mode} of ${tile}\\b`, 'i') }));
};

describe('Seven Pairs on screen', () => {
  it('scores 2 tai when the table plays it', async () => {
    const user = userEvent.setup();
    open();
    await turn(user, /Seven pairs/);

    await addTiles(user, SEVEN_PAIRS);

    // 2 tai at 50¢ / $1
    expect(payoutAmount()).toBe('$4.00');
    expect(scoredLines(2)).toEqual(['Seven Pairs+2 tai']);
  });

  it('is not a win at a table that does not play it, as by default, and a note points to Table settings', async () => {
    const user = userEvent.setup();
    open();

    await addTiles(user, SEVEN_PAIRS);

    expect(queryPayoutAmount()).not.toBeInTheDocument();
    expect(
      within(payoutRegion()).getByText('Seven pairs is switched off at this table. Turn it on in Table settings to score it.'),
    ).toBeInTheDocument();
  });
});

describe('The big hands on screen', () => {
  it('Thirteen Wonders is 13 tai: paid at the table limit, capped from 13', async () => {
    const user = userEvent.setup();
    open();

    await addTiles(user, THIRTEEN_WONDERS);

    expect(within(payoutRegion()).getByText('5 tai')).toBeInTheDocument();
    expect(within(payoutRegion()).getByText('capped from 13')).toBeInTheDocument();
    expect(payoutAmount()).toBe('$32.00');
  });

  it('Four Great Blessings wins the moment the fourth wind is declared, with no other tiles', async () => {
    const user = userEvent.setup();
    open();
    await declare(user, 'Pong', 'East wind');
    await declare(user, 'Pong', 'South wind');
    await declare(user, 'Pong', 'West wind');
    expect(queryPayoutAmount()).not.toBeInTheDocument();

    await declare(user, 'Pong', 'North wind');

    expect(payoutAmount()).toBe('$32.00');
    expect(scoredLines(5)).toEqual(['Four Great Blessings+5 tai']);
  });

  it('Eighteen Arhats: four Gangs and a pair score the table limit, with each Gang paying its own bite', async () => {
    const user = userEvent.setup();
    open();
    for (const tile of ['1 Characters', '2 Characters', '3 Characters', '4 Characters']) await declare(user, 'Gang', tile);
    await user.click(within(picker()).getByRole('tab', { name: 'Tile' }));

    await addTiles(user, ['5 Circles', '5 Circles']);

    // $32 for 5 tai, plus four exposed gangs at $1.50 each
    expect(scoredLines(5)).toEqual(['Eighteen Arhats+5 tai']);
    expect(payoutAmount()).toBe('$38.00');
  });
});

describe('Men Qing on screen', () => {
  it('a self-drawn win with nothing declared is +1 tai on top of Zi Mo, which the table can switch off', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, TWO_DRAGON_PONGS);
    await user.click(screen.getByRole('radio', { name: /Self-draw/ }));
    // 2 dragon pongs + Zi Mo + Men Qing = 4 tai
    expect(payoutAmount()).toBe('$24.00');

    await turn(user, /Men Qing/);

    // 3 tai without it
    expect(payoutAmount()).toBe('$12.00');
  });
});

describe('Robbing the Gang on screen', () => {
  const robbed = () => screen.getByRole('switch', { name: /Robbed a Gang/ });

  it('+1 tai on a discard win, listed in how you scored', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, TWO_DRAGON_PONGS);
    expect(payoutAmount()).toBe('$4.00');

    await user.click(robbed());

    // 2 tai + 1 = 3 tai
    expect(payoutAmount()).toBe('$8.00');
    expect(scoredLines(3)).toContain('Robbing the Gang (抢杠)+1 tai');
  });

  it('Undo switches it off', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, TWO_DRAGON_PONGS);
    await user.click(robbed());
    expect(robbed()).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Undo' }));

    expect(robbed()).not.toBeChecked();
  });
});
