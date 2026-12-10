import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { findTarget, MOTION } from '@/lib/motionTargets';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTiles } from '@/test/test-utils';

// An animation that can't find its element does nothing, without an error, so this is what notices.
describe('Everything the animations look for is on the page', () => {
  it('on a hand that has just won with a declared Pong', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);

    await user.click(screen.getByRole('tab', { name: 'Pong' }));
    await user.click(screen.getByRole('button', { name: 'Pong of 1 Circles' }));
    expect(findTarget(MOTION.newestSet)).not.toBeNull();
    await user.click(screen.getByRole('tab', { name: 'Tile' }));
    await addTiles(user, [
      '2 Circles',
      '2 Circles',
      '2 Circles',
      '3 Circles',
      '3 Circles',
      '3 Circles',
      '4 Circles',
      '4 Circles',
      '4 Circles',
      '5 Circles',
      '5 Circles',
    ]);

    // The pill's amount only shows once the card has scrolled away, which a test has no way to do
    const onThePage = Object.values(MOTION).filter((name) => name !== MOTION.pillPayout);
    for (const name of onThePage) expect(findTarget(name), name).not.toBeNull();
  });
});
