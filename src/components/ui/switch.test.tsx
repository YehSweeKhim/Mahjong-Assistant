import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Switch } from './switch';

function Example({ size }: { size?: 'sm' | 'default' }) {
  const [on, setOn] = useState(false);
  return (
    <label>
      Notify me
      <Switch checked={on} onCheckedChange={setOn} size={size} />
    </label>
  );
}

describe('Switch', () => {
  it('is a switch named by the label around it, and toggles when clicked', async () => {
    const user = userEvent.setup();
    render(<Example />);

    const toggle = screen.getByRole('switch', { name: 'Notify me' });
    expect(toggle).not.toBeChecked();
    await user.click(toggle);
    expect(toggle).toBeChecked();
    await user.click(toggle);
    expect(toggle).not.toBeChecked();
  });

  it('toggles from the keyboard with Space', async () => {
    const user = userEvent.setup();
    render(<Example size="sm" />);

    await user.tab();
    await user.keyboard(' ');

    expect(screen.getByRole('switch', { name: 'Notify me' })).toBeChecked();
  });
});
