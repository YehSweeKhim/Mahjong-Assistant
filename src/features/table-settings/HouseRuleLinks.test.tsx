import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { openTableSettings } from '@/test/test-utils';

const links = () => screen.queryAllByRole('button', { name: /in the Guide$/ });

describe('House rules link to the Guide where it has more to show', () => {
  it('only for the rules the Guide explains further', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await openTableSettings(user);

    expect(links().map((link) => link.getAttribute('aria-label'))).toEqual([
      'See Seven pairs in the Guide',
      'See Men Qing in the Guide',
      'See Ping Hu in the Guide',
    ]);
  });

  it('opens the Guide on that rule, without flipping its switch', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await openTableSettings(user);
    const before = screen.getByRole('switch', { name: /Men Qing/ }).getAttribute('aria-checked');

    await user.click(screen.getByRole('button', { name: 'See Men Qing in the Guide' }));

    expect(screen.getByRole('button', { name: /Men Qing\s*门清/ }).closest('[data-highlighted="true"]')).not.toBeNull();
    await openTableSettings(user);
    expect(screen.getByRole('switch', { name: /Men Qing/ })).toHaveAttribute('aria-checked', before!);
  });

  it('still flips a switch when its name or explanation is tapped', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await openTableSettings(user);
    const menQing = () => screen.getByRole('switch', { name: /Men Qing/ });

    await user.click(screen.getByText((_, element) => element?.tagName === 'LABEL' && element.textContent === 'Men Qing (门清)'));
    expect(menQing()).toHaveAttribute('aria-checked', 'false');
    await user.click(screen.getByText(/1 extra tai if you never claim/));
    expect(menQing()).toHaveAttribute('aria-checked', 'true');
  });
});
