import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import type { User } from '@/test/test-utils';

const openGuide = async () => {
  const user = userEvent.setup();
  render(<App storage={createMemoryStorage()} />);
  await user.click(screen.getByRole('button', { name: 'Guide' }));
  return user;
};
const search = async (user: User, words: string) => {
  await user.click(screen.getByRole('button', { name: 'Search the guide' }));
  await user.type(screen.getByRole('searchbox', { name: 'Search the guide' }), words);
};
const cards = () =>
  screen
    .queryAllByRole('button')
    .filter((b) => b.getAttribute('data-slot') === 'accordion-trigger')
    .map((b) => b.textContent);

describe('Searching the Guide', () => {
  it('starts as just an icon beside the tabs, and opens into a box in their place, ready to type', async () => {
    const user = await openGuide();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Search the guide' }));

    expect(screen.getByRole('searchbox', { name: 'Search the guide' })).toHaveFocus();
    expect(screen.queryByRole('tablist', { name: 'Guide' })).not.toBeInTheDocument();
  });

  it('narrows the ways to win as you type', async () => {
    const user = await openGuide();

    await search(user, 'flower');

    const found = cards();
    expect(found.some((c) => c!.includes('Your Flower'))).toBe(true);
    expect(found.some((c) => c!.includes('Eight Flowers'))).toBe(true);
    expect(found.some((c) => c!.includes('Pongpong'))).toBe(false);
  });

  it('finds a hand by its Chinese name', async () => {
    const user = await openGuide();

    await search(user, '对对胡');

    expect(cards()).toHaveLength(1);
    expect(cards()[0]).toContain('Pongpong Hu');
  });

  it.each(['Ping Hu', 'Ping Hu', 'pinghu', '平胡'])(
    '“%s” lists the Ping Hu hands first, and keeps cards that only mention it apart',
    async (typed) => {
      const user = await openGuide();

      await search(user, typed);

      const named = within(screen.getByRole('group', { name: 'Matches' }))
        .getAllByRole('button')
        .filter((b) => b.dataset.slot === 'accordion-trigger')
        .map((b) => b.textContent);
      expect(named).toHaveLength(2);
      expect(named[0]).toContain('Ping Hu');
      expect(named[1]).toContain('Smelly Ping Hu');
    },
  );

  it('puts cards that only mention the words under their own heading', async () => {
    const user = await openGuide();

    await search(user, 'Ping Hu');

    const mentions = screen.getByRole('group', { name: 'Also mention “Ping Hu”' });
    expect(mentions).toHaveTextContent('Full Colour');
  });

  it('does not match words scattered about a card: only the phrase as typed', async () => {
    const user = await openGuide();

    await search(user, 'hu ping');

    expect(screen.getByText('Nothing found for “hu ping”.')).toBeInTheDocument();
  });

  it('looks in How to play too', async () => {
    const user = await openGuide();

    await search(user, 'table limit');

    expect(within(screen.getByRole('region', { name: 'How to play' })).getByText('The table limit')).toBeInTheDocument();
  });

  it('says so when nothing matches, and can clear the words', async () => {
    const user = await openGuide();
    await search(user, 'xyzzy');
    expect(screen.getByText('Nothing found for “xyzzy”.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear search' }));

    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(cards().length).toBeGreaterThan(20);
  });

  it('closes back to the tabs with its ✕, or Escape, showing everything again', async () => {
    const user = await openGuide();
    await search(user, 'flower');

    await user.click(screen.getByRole('button', { name: 'Close search' }));

    expect(screen.getByRole('tablist', { name: 'Guide' })).toBeInTheDocument();
    expect(cards().length).toBeGreaterThan(20);
    expect(screen.getByRole('button', { name: 'Search the guide' })).toHaveFocus();

    await search(user, 'dragon');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });
});
