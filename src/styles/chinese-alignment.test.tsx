import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTiles, openQuickTai, openTableSettings } from '@/test/test-utils';

/**
 * Text that holds English and Chinese together, with nothing lining them up: wrap it in <WithZh>. A dropdown's
 * choices are left out, since they can't hold anything but plain text.
 */
function unaligned(): string[] {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const found: string[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? '';
    if (/[A-Za-z]/.test(text) && /[一-鿿]/.test(text) && !node.parentElement?.closest('option')) found.push(text);
  }
  return found;
}

describe('Chinese beside English is lined up everywhere', () => {
  it('on Table settings and in Quick tai', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);

    await openTableSettings(user);
    expect(unaligned()).toEqual([]);
    await openQuickTai(user);
    expect(unaligned()).toEqual([]);
  });

  it('in the Guide, both tabs', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await user.click(screen.getByRole('button', { name: 'Guide' }));
    // Open every card, so its tips are checked too
    for (const title of screen.getAllByRole('button', { expanded: false }).filter((b) => b.closest('[data-slot="accordion-item"]')))
      await user.click(title);
    expect(unaligned()).toEqual([]);

    await user.click(screen.getByRole('tab', { name: 'How to play' }));
    expect(unaligned()).toEqual([]);
  });

  it('on a hand that is not a win, and one that is', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await addTiles(user, [
      '1 Circles',
      '2 Circles',
      '3 Circles',
      '4 Circles',
      '5 Circles',
      '6 Circles',
      '7 Circles',
      '8 Circles',
      '9 Circles',
    ]);
    await addTiles(user, ['1 Characters', '2 Characters', '3 Characters', '5 Bamboo', '5 Bamboo']);
    expect(screen.getAllByText('Not a win yet')).not.toHaveLength(0);
    expect(unaligned()).toEqual([]);

    await user.click(screen.getByRole('radio', { name: 'Self-draw' }));
    expect(unaligned()).toEqual([]);
  });
});
