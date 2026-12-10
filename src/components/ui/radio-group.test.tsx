import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { RadioGroup, RadioGroupItem } from './radio-group';

function Example() {
  const [how, setHow] = useState('discard');
  return (
    <RadioGroup aria-label="How you won" value={how} onValueChange={(v) => setHow(String(v))}>
      <RadioGroupItem value="discard" aria-label="Discard">
        Discard
      </RadioGroupItem>
      <RadioGroupItem value="selfDraw" aria-label="Self-draw">
        Self-draw
      </RadioGroupItem>
    </RadioGroup>
  );
}

describe('RadioGroup', () => {
  it('is a radiogroup with one radio checked, and a click changes it', async () => {
    const user = userEvent.setup();
    render(<Example />);

    expect(screen.getByRole('radiogroup', { name: 'How you won' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Discard' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: 'Self-draw' }));
    expect(screen.getByRole('radio', { name: 'Self-draw' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Discard' })).not.toBeChecked();
  });

  it('changes the choice with the arrow keys, as a native radio group does', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.tab();
    expect(screen.getByRole('radio', { name: 'Discard' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Self-draw' })).toBeChecked();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Discard' })).toBeChecked();
  });
});
