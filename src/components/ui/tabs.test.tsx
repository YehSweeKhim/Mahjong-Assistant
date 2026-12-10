import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Tabs, TabsList, TabsTrigger } from './tabs';

function Example() {
  const [mode, setMode] = useState('build');
  return (
    <Tabs value={mode} onValueChange={(v) => setMode(String(v))}>
      <TabsList aria-label="Mode">
        <TabsTrigger value="build">Build hand</TabsTrigger>
        <TabsTrigger value="quick">Quick tai</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}

describe('Tabs', () => {
  it('is a tablist whose selected tab follows a click', async () => {
    const user = userEvent.setup();
    render(<Example />);

    expect(screen.getByRole('tablist', { name: 'Mode' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Build hand' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('tab', { name: 'Quick tai' }));
    expect(screen.getByRole('tab', { name: 'Quick tai' })).toHaveAttribute('aria-selected', 'true');
  });

  it('moves between tabs with the arrow keys', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.tab();
    expect(screen.getByRole('tab', { name: 'Build hand' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Quick tai' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Build hand' })).toHaveFocus();
  });
});
