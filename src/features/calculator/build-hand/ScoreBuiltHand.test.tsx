import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { addTiles, payoutAmount, payoutRegion, queryPayoutAmount } from '@/test/test-utils';
import { createMemoryStorage } from '@/test/memoryStorage';
import { App } from '@/App';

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

describe('Scoring a built hand', () => {
  it('a complete winning hand shows the payout and how it scored', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);

    await addTiles(user, TWO_DRAGON_PONGS);

    // 2 tai at 50¢ / $1 under Shooter pay
    expect(payoutAmount()).toBe('$4.00');
    const scored = within(payoutRegion()).getByRole('list', { name: 'How you scored 2 tai' });
    expect(
      within(scored)
        .getAllByRole('listitem')
        .map((li) => li.textContent?.replace('Why?', '')),
    ).toEqual(['Dragon Pong (中)+1 tai', 'Dragon Pong (發)+1 tai']);
  });

  it('follows the win method: the same hand self-drawn', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await addTiles(user, TWO_DRAGON_PONGS);

    await user.click(screen.getByRole('radio', { name: /Self-draw/ }));

    // 2 dragon pongs + Zi Mo + Men Qing = 4 tai self-draw: $8 from each of 3
    expect(payoutAmount()).toBe('$24.00');
  });

  it('a chicken hand says it needs at least 1 tai (a West Pong scores nothing for the East seat in the East round)', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);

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
      'West wind',
      'West wind',
      'West wind',
      'South wind',
      'South wind',
    ]);

    // Read as the paragraph's text: the Chinese sits in its own span
    expect(payoutRegion()).toHaveTextContent('This hand scores 0 tai (a chicken hand, 鸡胡). Your table needs at least 1 tai to win.');
    expect(queryPayoutAmount()).not.toBeInTheDocument();
  });

  it('tiles that are not a hand ask to check for a wrong tile tile', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);

    await addTiles(user, [
      '1 Characters',
      '2 Characters',
      '4 Characters',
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
    ]);

    expect(
      within(payoutRegion()).getByText("These 14 tiles don't make four sets and a pair. Did you tap a wrong tile?"),
    ).toBeInTheDocument();
  });

  it('a hand over the tai limit is paid at the limit, and the tai chip says what it was capped from', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);

    // Three Great Scholars 5 + Pongpong Hu 2 + Half Colour 2 + Half 1's & 9's 2 = 11 tai, at the default 5-tai limit.
    // The pair goes in first, so the winning tile completes a pong and the hand is not also Hidden Treasure
    await addTiles(user, [
      '9 Characters',
      '9 Characters',
      '1 Characters',
      '1 Characters',
      '1 Characters',
      'Red dragon',
      'Red dragon',
      'Red dragon',
      'Green dragon',
      'Green dragon',
      'Green dragon',
      'White dragon',
      'White dragon',
      'White dragon',
    ]);

    expect(within(payoutRegion()).getByText('5 tai')).toBeInTheDocument();
    expect(within(payoutRegion()).getByText('capped from 11')).toBeInTheDocument();
    // 5 tai at 50¢ / $1 under Shooter pay
    expect(payoutAmount()).toBe('$32.00');
    expect(within(payoutRegion()).getByRole('list', { name: 'How you scored 11 tai' })).toBeInTheDocument();
  });
});
