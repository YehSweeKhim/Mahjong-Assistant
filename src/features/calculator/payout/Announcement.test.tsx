import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { openQuickTai } from '@/test/test-utils';

describe('What a screen reader is told when the payout changes', () => {
  it('says how much you collect, then the tai', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await openQuickTai(user);

    // 3 tai at 50¢ / $1, won on a discard
    expect(screen.getByText('You collect $8.00, 3 tai')).toHaveAttribute('aria-live', 'polite');

    // and the instant payouts counted into the total are in it
    await user.click(screen.getByRole('button', { name: 'More: Concealed Gang (暗杠)' }));
    expect(screen.getByText('You collect $11.00, 3 tai')).toBeInTheDocument();
  });
});
