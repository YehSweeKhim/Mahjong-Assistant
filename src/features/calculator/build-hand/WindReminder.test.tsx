import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';

const picker = () => screen.getByRole('region', { name: 'Add a Tile (牌)' });
const wind = (name: string) => within(picker()).getByRole('button', { name: `Add ${name} wind` });
const marked = () => ['East', 'South', 'West', 'North'].filter((name) => wind(name).hasAttribute('aria-describedby'));

const dragon = (name: string) => within(picker()).getByRole('button', { name: `Add ${name} dragon` });

describe('Add tiles marks the winds and dragons that score', () => {
  it('marks East when it is both your seat and the round, worth 2 tai', () => {
    render(<App storage={createMemoryStorage()} />);

    expect(marked()).toEqual(['East']);
    expect(wind('East')).toHaveAccessibleDescription('Marked tiles score if you get three: East 東 gives 2 tai, a dragon 1 tai');
  });

  it('follows your seat on the Compass, marking it and the round wind', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);

    await user.click(screen.getByRole('radio', { name: /West/ }));

    expect(marked()).toEqual(['East', 'West']);
    expect(wind('West')).toHaveAccessibleDescription(
      'Marked tiles score if you get three: 1 tai for West 西 (your seat), East 東 (the round) or a dragon',
    );
  });

  it('marks all three dragons, whatever your seat', () => {
    render(<App storage={createMemoryStorage()} />);

    for (const name of ['Red', 'Green', 'White']) expect(dragon(name)).toHaveAttribute('aria-describedby');
  });
});
