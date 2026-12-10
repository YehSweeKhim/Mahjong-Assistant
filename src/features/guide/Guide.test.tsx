import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { GuidePage } from './GuidePage';
import { DEFAULT_HOUSE_RULES, GUIDE_ENTRIES, guideEntry } from '@/rules';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTiles, type User } from '@/test/test-utils';

const open = () => render(<App storage={createMemoryStorage()} />);
const openGuide = async (user: User) => user.click(screen.getByRole('button', { name: 'Guide' }));
const filter = (user: User, name: string) => user.click(screen.getByRole('tab', { name }));
/** A row's button, found by its hand name (the badge and the local term are in it too) */
const row = (name: RegExp) => screen.getByRole('button', { name });
const rows = () =>
  screen.getAllByRole('button').filter((b) => b.hasAttribute('aria-expanded') && b.getAttribute('data-slot') === 'accordion-trigger');

/** Finds a label by all its words: its Chinese sits in its own span, so no single text node holds them */
const wholeText = (label: string) => (_: string, element: Element | null) =>
  element?.tagName === 'SPAN' &&
  // the label itself, not a wrapper around it, which has no words of its own
  [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE) &&
  element.textContent?.replace(/\s+/g, ' ') === label.replace(/\s+/g, ' ');

describe('The Guide', () => {
  /** The entries that are rows in Ways to win; the rest are read as text in How to play */
  const ways = GUIDE_ENTRIES.filter((e) => e.category === 'winning' || e.category === 'bonus');
  const howToPlay = () => screen.getByRole('region', { name: 'How to play' });
  const section = (user: User, name: string) =>
    user.click(within(screen.getByRole('tablist', { name: 'Guide' })).getByRole('tab', { name }));
  const tabNames = (list: string) =>
    within(screen.getByRole('tablist', { name: list }))
      .getAllByRole('tab')
      .map((t) => t.textContent);

  it('opens from the nav on Ways to win with its three filters, and How to play a tab away', async () => {
    const user = userEvent.setup();
    open();

    await openGuide(user);

    expect(screen.getByRole('heading', { level: 1, name: 'Guide' })).toBeInTheDocument();
    expect(tabNames('Guide')).toEqual(['Ways to win', 'How to play']);
    expect(screen.getByRole('tab', { name: 'Ways to win' })).toHaveAttribute('aria-selected', 'true');
    expect(tabNames('Show')).toEqual(['All', 'Winning hands', 'Bonus tai']);
    expect(screen.getByText('Tap a card for tips and to try it out.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'How to play' })).not.toBeInTheDocument();
  });

  it('has a link in the intro straight to How to play', async () => {
    const user = userEvent.setup();
    open();
    await openGuide(user);

    await user.click(screen.getByRole('button', { name: 'How to play' }));

    expect(howToPlay()).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'How to play' })).toHaveAttribute('aria-selected', 'true');
  });

  it.each([
    ['Your Flower', ['East 東 the 1s', 'West 西 the 3s'], 8],
    ['Animals', ['Cat 猫', 'Centipede 蜈蚣'], 4],
    ['Four Flowers of One Colour', ['All four red', 'or all four blue'], 8],
    ['Dragon Pong', ['Red 中', 'or green 發', 'or white 白'], 9],
  ])('the %s card shows just the tiles it is about, named, not a whole hand', async (name, labels, tiles) => {
    const user = userEvent.setup();
    open();
    await openGuide(user);

    const card = screen
      .getByRole('button', { name: new RegExp(`tai\\s*${name}(?! of)`) })
      .closest('[data-slot="accordion-item"]') as HTMLElement;

    for (const label of labels) expect(within(card).getByText(wholeText(label))).toBeVisible();
    expect(card.querySelectorAll('img')).toHaveLength(tiles);
  });

  it.each([
    ['ping-hu', ['Two different tiles can win it', 'Only one tile can win it']],
    ['seven-pairs', ['Two different pairs', 'Four of one tile isn’t two pairs']],
    ['hidden-treasure', ['The thrown tile makes your pair', 'The thrown tile makes a Pong']],
  ])('pictures the %s warning: what counts beside what does not', async (_, captions) => {
    const user = userEvent.setup();
    open();
    await openGuide(user);

    for (const caption of captions) {
      expect(screen.getByText(caption)).toBeVisible();
      // inside the Important block, with the words they illustrate
      expect(screen.getByText(caption).closest('figure')!.parentElement!.parentElement).toHaveTextContent('Important:');
      expect(screen.getByText(caption).closest('figcaption')).toHaveTextContent(/^[✓✕](Counts|Doesn’t count): /);
    }
  });

  it.each([
    ['Open Table settings', 'Table settings'],
    ['Set your tai limit', 'Table settings'],
  ])('How to play: “%s” goes to %s', async (button, page) => {
    const user = userEvent.setup();
    open();
    await openGuide(user);
    await section(user, 'How to play');

    await user.click(within(howToPlay()).getByRole('button', { name: button }));

    expect(screen.getByRole('heading', { level: 1, name: page })).toBeInTheDocument();
  });

  it('How to play: instant payouts can be tried in Quick tai', async () => {
    const user = userEvent.setup();
    open();
    await openGuide(user);
    await section(user, 'How to play');

    await user.click(within(howToPlay()).getByRole('button', { name: 'Try it in Quick tai' }));

    expect(screen.getByRole('tab', { name: 'Quick tai' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('region', { name: 'Instant payouts' })).toBeInTheDocument();
  });

  it('warns on the closed card when your table has that house rule off, and not once it is on', async () => {
    const user = userEvent.setup();
    open();
    await openGuide(user);
    const card = (name: RegExp) => row(name).closest('[data-slot="accordion-item"]') as HTMLElement;
    const warning = (name: RegExp) => within(card(name)).queryByRole('note');

    // by default Seven Pairs is off and Men Qing on
    expect(warning(/Seven Pairs/)).toHaveTextContent('Off at your table. Seven Pairs won’t score until you turn it on in Table settings.');
    expect(warning(/Men Qing/)).not.toBeInTheDocument();
    expect(warning(/^4 tai\s*Ping Hu\s*平胡/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Stakes/ }));
    await user.click(screen.getByRole('switch', { name: /Seven pairs/ }));
    await openGuide(user);

    expect(warning(/Seven Pairs/)).not.toBeInTheDocument();
  });

  it('draws every tile the same size, in both tabs', async () => {
    const user = userEvent.setup();
    open();
    await openGuide(user);
    const sizes = () => new Set([...document.querySelectorAll('main .tile')].map((t) => t.parentElement!.className));
    const ways = sizes();

    await section(user, 'How to play');

    expect(ways.size).toBe(1);
    expect(sizes()).toEqual(ways);
  });

  it('draws no tiles for the bonuses that are about how you win, not which tiles you hold', async () => {
    const user = userEvent.setup();
    open();
    await openGuide(user);

    for (const name of [/Zi Mo\s*自摸/, /Men Qing\s*门清/]) {
      expect((row(name).closest('[data-slot="accordion-item"]') as HTMLElement).querySelectorAll('img')).toHaveLength(0);
    }
  });

  it('shows tiles for the goal, the instant payouts and Gangs', async () => {
    const user = userEvent.setup();
    open();
    await openGuide(user);

    await section(user, 'How to play');

    const text = howToPlay();
    for (const label of ['Pair 对', 'Cat 猫 and rat 鼠', 'All four red flowers (or all four blue)', 'Concealed Gang 暗杠'])
      expect(within(text).getByText(wholeText(label))).toBeVisible();
    expect(text.querySelectorAll('.tile-back')).toHaveLength(2);
    expect(text.querySelectorAll('img').length).toBeGreaterThan(20);
  });

  it('says how to play in plain text, with nothing to tap open to read it', async () => {
    const user = userEvent.setup();
    open();
    await openGuide(user);

    await section(user, 'How to play');

    expect(howToPlay()).toHaveTextContent('4 sets and 1 pair');
    for (const e of GUIDE_ENTRIES.filter((e) => e.category === 'howToPlay' || e.category === 'tips')) {
      expect(within(howToPlay()).getByText(e.summary)).toBeVisible();
    }
    expect(within(howToPlay()).getByRole('heading', { level: 2, name: 'Tips' })).toBeInTheDocument();
    expect(rows()).toHaveLength(0);
  });

  it('lists every way to win under All, and only those', async () => {
    const user = userEvent.setup();
    open();
    await openGuide(user);

    expect(rows()).toHaveLength(ways.length);
  });

  it.each([
    ['Winning hands', 'winning'],
    ['Bonus tai', 'bonus'],
  ])('the %s filter shows only that category, and All brings the rest back', async (tab, category) => {
    const user = userEvent.setup();
    open();
    await openGuide(user);

    await filter(user, tab);

    expect(rows()).toHaveLength(GUIDE_ENTRIES.filter((e) => e.category === category).length);
    await filter(user, 'All');
    expect(rows()).toHaveLength(ways.length);
  });

  it('puts Ping Hu under Winning hands and Zi Mo under Bonus tai', async () => {
    const user = userEvent.setup();
    open();
    await openGuide(user);

    await filter(user, 'Winning hands');
    expect(row(/^4 tai\s*Ping Hu/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Zi Mo/ })).not.toBeInTheDocument();

    await filter(user, 'Bonus tai');
    expect(row(/Zi Mo/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^4 tai\s*Ping Hu/ })).not.toBeInTheDocument();
  });

  it('shows each row as a tai badge, the hand name and its local term', async () => {
    const user = userEvent.setup();
    open();
    await openGuide(user);

    expect(row(/^4 tai\s*Ping Hu\s*平胡/)).toBeInTheDocument();
    expect(row(/^2 tai\s*Pongpong Hu\s*对对胡/)).toBeInTheDocument();
    expect(row(/^\+1 tai\s*Zi Mo\s*自摸/)).toBeInTheDocument();
  });

  it('a tap expands a row to its summary and a Watch out tip, and another tap closes it', async () => {
    const user = userEvent.setup();
    open();
    await openGuide(user);
    const pingHu = row(/^4 tai\s*Ping Hu\s*平胡/);
    expect(pingHu).toHaveAttribute('aria-expanded', 'false');

    await user.click(pingHu);

    expect(pingHu).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/Make four Chis \(runs like 3-4-5\) and a pair, with no flowers or animals/)).toBeVisible();
    expect(screen.getByText(/If you get any flower or animal, it becomes Smelly Ping Hu/)).toBeVisible();
    expect(screen.getByText('Watch out')).toBeVisible();

    await user.click(pingHu);
    expect(pingHu).toHaveAttribute('aria-expanded', 'false');
  });

  it('says what each hand is without opening its card; opening adds only the extras', async () => {
    const user = userEvent.setup();
    open();
    await openGuide(user);

    expect(screen.getByText(/Make four Chis \(runs like 3-4-5\) and a pair, with no flowers or animals/)).toBeVisible();
    expect(screen.queryByText('Watch out')).not.toBeInTheDocument();

    await user.click(row(/^4 tai\s*Ping Hu\s*平胡/));

    expect(screen.getByText('Watch out')).toBeVisible();
  });

  it('opens and closes from anywhere on the card, not just its title', async () => {
    const user = userEvent.setup();
    open();
    await openGuide(user);
    const pingHu = row(/^4 tai\s*Ping Hu\s*平胡/);
    const card = pingHu.closest('[data-slot="accordion-item"]') as HTMLElement;

    await user.click(within(card).getByRole('group', { name: 'Example tiles' }));
    expect(pingHu).toHaveAttribute('aria-expanded', 'true');

    await user.click(within(card).getByText(/Make four Chis \(runs like 3-4-5\) and a pair, with no flowers or animals/));
    expect(pingHu).toHaveAttribute('aria-expanded', 'false');

    await user.click(card);
    expect(pingHu).toHaveAttribute('aria-expanded', 'true');
  });

  it('draws the example tiles on their own line, 14 for a plain hand', async () => {
    const user = userEvent.setup();
    open();
    await openGuide(user);

    const example = within(row(/^4 tai\s*Ping Hu\s*平胡/).closest('[data-slot="accordion-item"]') as HTMLElement).getByRole('group', {
      name: 'Example tiles',
    });

    expect(example.querySelectorAll('img')).toHaveLength(14);
  });

  it('shows a hand with declared Gangs as four sets of four tiles, and the concealed Gangs face down', async () => {
    const user = userEvent.setup();
    open();
    await openGuide(user);

    const example = within(row(/Eighteen Arhats/).closest('[data-slot="accordion-item"]') as HTMLElement).getByRole('group', {
      name: 'Example tiles',
    });

    // two exposed gangs (8 tiles), two concealed gangs (2 face up each, 2 face down each) and the pair
    expect(example.querySelectorAll('img')).toHaveLength(8 + 4 + 2);
    expect(example.querySelectorAll('.tile-back')).toHaveLength(4);
  });

  it('tags the house rules, and puts what can stop a hand winning on the closed card', async () => {
    const user = userEvent.setup();
    open();
    await openGuide(user);

    expect(within(row(/Seven Pairs/)).getByText('House rule')).toBeInTheDocument();
    expect(within(row(/Men Qing/)).getByText('House rule')).toBeInTheDocument();
    expect(within(row(/Hidden Treasure/)).queryByText('House rule')).not.toBeInTheDocument();
    expect(within(row(/^2 tai\s*Pongpong Hu/)).queryByText('House rule')).not.toBeInTheDocument();

    // nothing opened: these are read before anyone relies on the hand
    for (const id of ['ping-hu', 'seven-pairs', 'hidden-treasure']) {
      expect(screen.getByText(guideEntry(id)!.mustKnow!)).toBeVisible();
    }
    expect(screen.queryByText('Watch out')).not.toBeInTheDocument();
  });

  it('keeps the hand you were building: the Guide is a visit, not a reset', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, ['1 Characters', '2 Characters', '3 Characters']);

    await openGuide(user);
    await user.click(screen.getByRole('button', { name: 'Calculate' }));

    expect(within(screen.getByRole('region', { name: 'Your hand' })).getByRole('status')).toHaveTextContent('3 / 14');
  });

  it('opens on How to play and marks the line, when a link asks for one there', () => {
    render(
      <GuidePage
        focusRuleId="max-tai"
        onLoad={() => {}}
        onOpenSettings={() => {}}
        onOpenQuickTai={() => {}}
        houseRules={DEFAULT_HOUSE_RULES}
      />,
    );

    const marked = document.querySelectorAll('[data-highlighted]');

    expect(marked).toHaveLength(1);
    expect(marked[0]).toHaveTextContent('The table limit');
  });
});
