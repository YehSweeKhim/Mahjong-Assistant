import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { openQuickTai, openTableSettings, payoutAmount } from '@/test/test-utils';
import { createMemoryStorage } from '@/test/memoryStorage';
import { App } from '@/App';

describe('Max tai', () => {
  it('a table playing to 13 sees a 13-row payout chart and can pick 13 tai, and it is remembered', async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    const first = render(<App storage={storage} />);

    await openTableSettings(user);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tai limit' }), '13 tai');

    const chart = screen.getByRole('table', { name: /50¢ \/ \$1/ });
    expect(within(chart).getAllByRole('row')).toHaveLength(1 + 13);
    // 13 tai at 50¢ / $1: $2,048 / $4,096. A self-draw and the shooter each cost $4,096, the other two $2,048
    const thirteen = within(chart).getByRole('row', { name: /^13 / });
    expect(within(thirteen).getAllByText('$4,096')).toHaveLength(2);
    expect(within(thirteen).getByText('$2,048')).toBeInTheDocument();

    await openQuickTai(user);
    expect(within(screen.getByRole('radiogroup', { name: 'Agreed tai' })).getAllByRole('radio')).toHaveLength(13);
    await user.click(screen.getByRole('radio', { name: '13 tai' }));
    expect(payoutAmount()).toBe('$8,192.00');

    first.unmount();
    render(<App storage={storage} />);
    await openTableSettings(user);
    expect(screen.getByRole('combobox', { name: 'Tai limit' })).toHaveDisplayValue('13 tai');
  });

  it('lowering the Max tai keeps the chosen Quick tai valid', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await openTableSettings(user);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tai limit' }), '8 tai');
    await openQuickTai(user);
    await user.click(screen.getByRole('radio', { name: '8 tai' }));

    await openTableSettings(user);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tai limit' }), '5 tai');
    await openQuickTai(user);

    expect(screen.getByRole('radio', { name: '5 tai' })).toBeChecked();
    expect(payoutAmount()).toBe('$32.00');

    // Raising the max again doesn't bring the old 8 tai back
    await openTableSettings(user);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tai limit' }), '8 tai');
    await openQuickTai(user);
    expect(screen.getByRole('radio', { name: '5 tai' })).toBeChecked();
  });

  it('defaults to 5 tai when nothing valid is saved', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage(JSON.stringify({ maxTai: 7 }))} />);
    await openTableSettings(user);

    expect(screen.getByRole('combobox', { name: 'Tai limit' })).toHaveDisplayValue('5 tai');
  });
});
