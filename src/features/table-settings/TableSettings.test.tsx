import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { payoutAmount, payoutRegion } from '@/test/test-utils';
import { createMemoryStorage } from '@/test/memoryStorage';
import { App } from '@/App';

describe('Table settings', () => {
  it('choosing $1 / $2 stakes changes the Quick tai payout and the stakes button', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);

    await user.click(screen.getByRole('button', { name: /Stakes 50¢ \/ \$1/ }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Stakes' }), '$1 / $2');
    await user.click(screen.getByRole('button', { name: 'Calculate' }));
    await user.click(screen.getByRole('tab', { name: 'Quick tai' }));
    await user.click(screen.getByRole('radio', { name: '3 tai' }));

    expect(payoutAmount()).toBe('$16.00');
    expect(screen.getByRole('button', { name: /Stakes \$1 \/ \$2/ })).toBeInTheDocument();
  });

  it('by default everyone pays on a discard, with the shooter paying the larger share', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);

    await user.click(screen.getByRole('tab', { name: 'Quick tai' }));
    await user.click(screen.getByRole('radio', { name: '3 tai' }));

    const payout = payoutRegion();
    expect(within(within(payout).getByRole('listitem', { name: /^Shooter/ })).getByText('-$4.00')).toBeInTheDocument();
    expect(within(within(payout).getByRole('listitem', { name: /Other two players/ })).getByText('-$2.00')).toBeInTheDocument();
    expect(payoutAmount()).toBe('$8.00');
    // and the card says how that adds up, without opening the receipt
    expect(within(payout).getByText('Shooter pays $4.00, the other two $2.00 each')).toBeInTheDocument();
  });

  it('turning Shooter pay on makes the shooter pay it all', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);

    await user.click(screen.getByRole('button', { name: /Stakes/ }));
    await user.click(screen.getByRole('switch', { name: /Shooter pay/ }));
    await user.click(screen.getByRole('button', { name: 'Calculate' }));
    await user.click(screen.getByRole('tab', { name: 'Quick tai' }));
    await user.click(screen.getByRole('radio', { name: '3 tai' }));

    expect(within(within(payoutRegion()).getByRole('listitem', { name: /^Shooter/ })).getByText('-$8.00')).toBeInTheDocument();
    expect(within(payoutRegion()).getByText('Shooter pays you $8.00')).toBeInTheDocument();
    expect(payoutAmount()).toBe('$8.00');
  });

  it('remembers the stakes and house rules on this device after the app is reopened', async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    const first = render(<App storage={storage} />);
    await user.click(screen.getByRole('button', { name: /Stakes/ }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Stakes' }), '30¢ / 60¢ (三六半)');
    await user.click(screen.getByRole('switch', { name: /Seven pairs/ }));
    first.unmount();

    render(<App storage={storage} />);

    expect(screen.getByRole('button', { name: /Stakes 30¢ \/ 60¢/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Stakes/ }));
    expect(screen.getByRole('switch', { name: /Seven pairs/ })).toBeChecked();
    expect(screen.getByRole('switch', { name: /Shooter pay/ })).not.toBeChecked();
  });

  it('falls back to the default stakes and rules when saved settings are unreadable', () => {
    render(<App storage={createMemoryStorage('{not json')} />);

    expect(screen.getByRole('button', { name: /Stakes 50¢ \/ \$1/ })).toBeInTheDocument();
  });

  it('the payout chart matches the rounded 30¢/60¢ table: at 3 tai, $1.50 each on a self-draw and $3.30 from a shooter paying for all', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await user.click(screen.getByRole('button', { name: /Stakes/ }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Stakes' }), '30¢ / 60¢ (三六半)');
    await user.click(screen.getByRole('switch', { name: /Shooter pay/ }));

    const chart = screen.getByRole('table', { name: /30¢ \/ 60¢/ });
    expect(
      within(chart)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['Tai', 'Winner drew it Zi mo (自摸), each pays', 'You threw it Shooter, pays for all 3']);
    const threeTai = within(chart).getByRole('row', { name: /^3 / });
    expect(
      within(threeTai)
        .getAllByRole('cell')
        .map((c) => c.textContent),
    ).toEqual(['$1.50', '$3.30']);
  });

  it('with Shooter pay off, the chart says everyone pays and shows what the shooter and the other two each pay', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await user.click(screen.getByRole('button', { name: /Stakes/ }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Stakes' }), '30¢ / 60¢ (三六半)');

    expect(screen.getByText(/Everyone pays, but whoever threw the winning tile pays more/)).toBeInTheDocument();
    const chart = screen.getByRole('table', { name: /30¢ \/ 60¢/ });
    expect(within(chart).getByRole('columnheader', { name: /Someone else threw it/ })).toBeInTheDocument();
    // 3 tai at 30¢ / 60¢ is 90¢ / $1.50: self-draw $1.50 each, the shooter $1.50, each of the other two 90¢
    const threeTai = within(chart).getByRole('row', { name: /^3 / });
    expect(
      within(threeTai)
        .getAllByRole('cell')
        .map((c) => c.textContent),
    ).toEqual(['$1.50', '$1.50', '90¢']);
  });

  it('offers every stakes choice smallest first, naming 30¢ / 60¢ as San Liu Ban (三六半), and every tai limit', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await user.click(screen.getByRole('button', { name: /Stakes/ }));

    const options = (name: string) =>
      within(screen.getByRole('combobox', { name }))
        .getAllByRole('option')
        .map((o) => o.textContent);
    expect(options('Stakes')).toEqual(['10¢ / 20¢', '20¢ / 40¢', '30¢ / 60¢ (三六半)', '50¢ / $1', '$1 / $2', '$2 / $4', 'Custom']);
    expect(options('Tai limit')).toEqual(['5 tai', '6 tai', '8 tai', '10 tai', '13 tai']);
  });

  it('falls back to stakes saved by an earlier version when the newer field cannot be used', () => {
    const saved = { stakesId: 'custom', customStakes: null, stakesPresetId: 'p1.00' };
    render(<App storage={createMemoryStorage(JSON.stringify(saved))} />);

    expect(screen.getByRole('button', { name: /Stakes \$1 \/ \$2/ })).toBeInTheDocument();
  });

  it('saves preset stakes under the old field too, so an older copy of the app still reads them', async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    render(<App storage={storage} />);
    await user.click(screen.getByRole('button', { name: /Stakes/ }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Stakes' }), '$2 / $4');

    expect(JSON.parse(storage.read() ?? '{}')).toMatchObject({ stakesId: 'p2.00', stakesPresetId: 'p2.00' });
  });

  it('keeps stakes saved by an earlier version of the app', () => {
    render(<App storage={createMemoryStorage(JSON.stringify({ stakesPresetId: 'p1.00' }))} />);

    expect(screen.getByRole('button', { name: /Stakes \$1 \/ \$2/ })).toBeInTheDocument();
  });
});
