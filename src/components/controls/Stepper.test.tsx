import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Stepper } from './Stepper';

function Example() {
  const [value, setValue] = useState(0);
  return <Stepper label="Concealed Gang" value={value} onChange={setValue} />;
}

describe('Stepper', () => {
  it('counts up and down with its buttons, and the minus button is off at 0', async () => {
    const user = userEvent.setup();
    render(<Example />);
    const fewer = screen.getByRole('button', { name: 'Fewer: Concealed Gang' });
    const spin = screen.getByRole('spinbutton', { name: 'Concealed Gang' });

    expect(fewer).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'More: Concealed Gang' }));
    await user.click(screen.getByRole('button', { name: 'More: Concealed Gang' }));
    expect(spin).toHaveAttribute('aria-valuenow', '2');
    await user.click(fewer);
    expect(spin).toHaveAttribute('aria-valuenow', '1');
  });

  it('counts with the arrow keys and never goes below 0', async () => {
    const user = userEvent.setup();
    render(<Example />);
    const spin = screen.getByRole('spinbutton', { name: 'Concealed Gang' });

    spin.focus();
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowDown}');
    expect(spin).toHaveAttribute('aria-valuenow', '1');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(spin).toHaveAttribute('aria-valuenow', '0');
  });
});
