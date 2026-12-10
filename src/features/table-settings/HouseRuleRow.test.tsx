import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HouseRuleRow } from './HouseRuleRow';

describe('A house rule', () => {
  const show = (onChange = vi.fn()) =>
    render(<HouseRuleRow label="Seven pairs" description="Seven pairs wins." checked={false} onChange={onChange} onOpenRule={vi.fn()} />);

  // What Base UI asks for when the label sits beside its switch rather than around it
  it('has a real button for its switch', () => {
    show();

    expect(screen.getByRole('switch', { name: 'Seven pairs' }).tagName).toBe('BUTTON');
  });

  it.each(['the switch', 'its name', 'its explanation'])('flips once when you tap %s', async (what) => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    show(onChange);

    await user.click(
      what === 'the switch' ? screen.getByRole('switch') : screen.getByText(what === 'its name' ? 'Seven pairs' : 'Seven pairs wins.'),
    );

    expect(onChange.mock.calls).toEqual([[true]]);
  });
});
