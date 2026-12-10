import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTiles, payoutAmount, payoutRegion, type User } from '@/test/test-utils';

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
// Four chis and a pair, won on the middle 3 of 2-3-4: not ping hu on a discard, and the card says why
const MIDDLE_WAIT = [
  '2 Characters',
  '4 Characters',
  '4 Circles',
  '5 Circles',
  '6 Circles',
  '6 Bamboo',
  '7 Bamboo',
  '8 Bamboo',
  '3 Bamboo',
  '4 Bamboo',
  '5 Bamboo',
  '5 Circles',
  '5 Circles',
  '3 Characters',
];

const open = () => render(<App storage={createMemoryStorage()} />);
const goTo = (user: User, page: 'Calculate' | 'Guide') => user.click(screen.getByRole('button', { name: page }));
const guideRow = (name: RegExp) => screen.getByRole('button', { name }).closest('[data-slot="accordion-item"]') as HTMLElement;
const rackCount = () => within(screen.getByRole('region', { name: 'Your hand' })).getByRole('status').textContent;
/** Open a Guide entry's row and press Load in calculator */
const load = async (user: User, name: RegExp) => {
  await goTo(user, 'Guide');
  await user.click(screen.getByRole('button', { name }));
  await user.click(within(guideRow(name)).getByRole('button', { name: 'Load in calculator' }));
};

describe('From a score to the Guide', () => {
  it('each How you scored line has a Why? that opens its Guide entry, expanded and highlighted', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, TWO_DRAGON_PONGS);

    await user.click(within(payoutRegion()).getAllByRole('button', { name: 'Why? Dragon Pong (發)' })[0] as HTMLElement);

    expect(screen.getByRole('heading', { level: 1, name: 'Guide' })).toBeInTheDocument();
    const entry = guideRow(/^1 tai\s*Dragon Pong/);
    expect(within(entry).getByRole('button', { name: /Dragon Pong/ })).toHaveAttribute('aria-expanded', 'true');
    expect(entry).toHaveAttribute('data-highlighted', 'true');
  });

  it('a note links to its rule too (See rule)', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, MIDDLE_WAIT);

    await user.click(within(payoutRegion()).getByRole('button', { name: /^See rule/ }));

    expect(guideRow(/^4 tai\s*Ping Hu\s*平胡/)).toHaveAttribute('data-highlighted', 'true');
  });

  it('going back to Calculate shows the same hand, winning tile, seat and win method', async () => {
    const user = userEvent.setup();
    open();
    await user.click(within(screen.getByRole('radiogroup', { name: 'Your seat' })).getByRole('radio', { name: 'South' }));
    await addTiles(user, TWO_DRAGON_PONGS);
    await user.click(screen.getByRole('radio', { name: /Self-draw/ }));
    const before = payoutAmount();

    await user.click(within(payoutRegion()).getAllByRole('button', { name: /^Why\? / })[0] as HTMLElement);
    await goTo(user, 'Calculate');

    expect(rackCount()).toBe('14 / 14');
    expect(within(screen.getByRole('radiogroup', { name: 'Your seat' })).getByRole('radio', { name: 'South' })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Self-draw/ })).toBeChecked();
    expect(payoutAmount()).toBe(before);
  });

  it('opening the Guide from the nav highlights nothing', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, TWO_DRAGON_PONGS);
    await user.click(within(payoutRegion()).getAllByRole('button', { name: /^Why\? / })[0] as HTMLElement);
    await goTo(user, 'Calculate');

    await goTo(user, 'Guide');

    expect(document.querySelector('[data-highlighted="true"]')).toBeNull();
  });
});

describe('Load in calculator', () => {
  it('fills Build hand with the example and switches to Calculate', async () => {
    const user = userEvent.setup();
    open();

    await load(user, /^4 tai\s*Ping Hu\s*平胡/);

    expect(rackCount()).toBe('14 / 14');
    // 4 tai on a discard at 50¢ / $1 under Shooter pay
    expect(payoutAmount()).toBe('$16.00');
    expect(within(screen.getByRole('radiogroup', { name: 'Your seat' })).getByRole('radio', { name: 'West' })).toBeChecked();
  });

  it('shows the loaded hand in its sets, as the Guide drew it', async () => {
    const user = userEvent.setup();
    open();

    await load(user, /^4 tai\s*Full Colour/);

    const hand = screen.getByRole('region', { name: 'Your hand' });
    const trays = [...hand.querySelectorAll('[data-set-group]')];
    // four sets of three, then the pair, each on a tray of its own
    expect(trays.map((tray) => tray.querySelectorAll('[data-flip-id]').length)).toEqual([3, 3, 3, 3, 2]);
  });

  it('brings the declared sets along', async () => {
    const user = userEvent.setup();
    open();

    await load(user, /Eighteen Arhats/);

    expect(
      within(screen.getByRole('region', { name: 'Your hand' })).getAllByRole('group', { name: /^(Gang|Concealed Gang) of/ }),
    ).toHaveLength(4);
    expect(rackCount()).toBe('2 / 2');
  });

  it('brings the flowers and animals along', async () => {
    const user = userEvent.setup();
    open();

    await load(user, /^2 tai\s*Four Flowers of One Colour/);

    const bonus = screen.getByRole('region', { name: 'Flowers & animals' });
    expect(within(bonus).getAllByRole('button', { pressed: true })).toHaveLength(4);
  });

  it('uses the way the example was won', async () => {
    const user = userEvent.setup();
    open();

    await load(user, /^\+1 tai\s*Zi Mo/);

    expect(screen.getByRole('radio', { name: /Self-draw/ })).toBeChecked();
  });

  it('switches out of Quick tai to Build hand', async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole('tab', { name: 'Quick tai' }));

    await load(user, /^4 tai\s*Ping Hu\s*平胡/);

    expect(screen.getByRole('tab', { name: 'Build hand' })).toHaveAttribute('aria-selected', 'true');
  });

  it('is one step that Undo takes back to your own hand', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, ['1 Characters', '2 Characters']);
    await load(user, /^4 tai\s*Ping Hu\s*平胡/);

    await user.click(screen.getByRole('button', { name: 'Undo' }));

    expect(rackCount()).toBe('2 / 14');
  });
});

describe('Loading an example leaves your table’s round alone', () => {
  const roundCoin = () => screen.getByRole('button', { name: /^Round wind:/ });
  const round = () => roundCoin().getAttribute('aria-label');
  const SOUTH = 'Round wind: South. Change round';
  const EAST = 'Round wind: East. Change round';

  /** A table in the South round, which then loads an example (scored in the East round) */
  const inTheSouthRound = async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    const view = render(<App storage={storage} />);
    await user.click(roundCoin());
    expect(round()).toBe(SOUTH);
    await load(user, /Dragon Pong\s*箭刻/);
    return { user, storage, view };
  };

  it('scores the example in its own round, without saving it', async () => {
    const { storage, view } = await inTheSouthRound();
    expect(round()).toBe(EAST);
    expect(JSON.parse(storage.read()!).roundWind).toBe('south');

    view.unmount();
    render(<App storage={storage} />);
    expect(round()).toBe(SOUTH);
  });

  it('Undo brings your round back with your tiles', async () => {
    const { user } = await inTheSouthRound();

    await user.click(screen.getByRole('button', { name: 'Undo' }));

    expect(round()).toBe(SOUTH);
  });

  it('Clear brings your round back too', async () => {
    const { user } = await inTheSouthRound();

    await user.click(screen.getByRole('button', { name: 'Clear hand' }));

    expect(round()).toBe(SOUTH);
  });

  it('tapping the coin while an example is up sets your table’s round, from the one shown', async () => {
    const { user, storage } = await inTheSouthRound();

    await user.click(roundCoin());

    // the example showed East, so the next one is South
    expect(round()).toBe(SOUTH);
    await user.click(roundCoin());
    expect(round()).toBe('Round wind: West. Change round');
    expect(JSON.parse(storage.read()!).roundWind).toBe('west');
  });
});
