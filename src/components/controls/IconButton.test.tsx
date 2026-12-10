import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { IconButton } from './IconButton';

describe('IconButton', () => {
  it('is a button named by its label, which is also its tooltip, and calls onClick', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <IconButton label="Undo" onClick={onClick}>
        <svg />
      </IconButton>,
    );

    const button = screen.getByRole('button', { name: 'Undo' });
    expect(button).toHaveAttribute('title', 'Undo');
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does nothing while disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <IconButton label="Clear hand" variant="destructive" disabled onClick={onClick}>
        <svg />
      </IconButton>,
    );

    await user.click(screen.getByRole('button', { name: 'Clear hand' }));
    expect(onClick).not.toHaveBeenCalled();
  });
});
