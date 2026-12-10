import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTile, addTiles } from '@/test/test-utils';

afterEach(() => {
  delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
  document.querySelectorAll('[data-coin], [data-flight], [data-ghost]').forEach((n) => n.remove());
});

const open = () => render(<App storage={createMemoryStorage()} />);
const rack = () => screen.getByRole('region', { name: 'Your hand' });
const rackTile = (name: string) => within(rack()).getByRole('button', { name: `Remove ${name}` });
/** Animations that never finish: enough to see what was started */
const neverFinishing = () => {
  HTMLElement.prototype.animate = () => ({ finished: new Promise<void>(() => {}), cancel() {} }) as unknown as Animation;
};

describe('the rack keeps each tile its own element', () => {
  it('adding a tile in front does not rebuild the tiles after it, so a tile can fly to its slot', async () => {
    const user = userEvent.setup();
    open();
    await addTile(user, '5 Circles');
    const before = rackTile('5 Circles');

    await addTile(user, '1 Characters');

    expect(rackTile('5 Circles')).toBe(before);
  });
});

describe('removing from the hand', () => {
  const count = () => within(rack()).getByRole('status').textContent;

  it('happens on the tap, without waiting for the animation, so quick taps remove the tiles tapped', async () => {
    const user = userEvent.setup();
    open();
    await addTiles(user, ['1 Characters', '2 Characters', '3 Characters', '4 Circles']);
    // The last tile's fly-in starts a frame after the tap, and hides the tile until it lands. Let that frame pass
    // before animations are switched on, or on a slow machine it hides the tile this test looks for
    await new Promise((r) => requestAnimationFrame(r));
    neverFinishing();

    await user.click(rackTile('1 Characters'));
    await user.click(rackTile('3 Characters'));

    expect(count()).toBe('2 / 14');
    expect(rackTile('2 Characters')).toBeInTheDocument();
    expect(rackTile('4 Circles')).toBeInTheDocument();
  });
});
