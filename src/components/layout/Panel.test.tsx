import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Panel, PanelHint } from './Panel';

describe('Panel', () => {
  it('is a region named by its title, with a hint under it', () => {
    render(
      <Panel title="Agreed tai" hint="The total your table agreed.">
        <button type="button">1</button>
      </Panel>,
    );

    expect(screen.getByRole('region', { name: 'Agreed tai' })).toHaveTextContent('The total your table agreed.');
    expect(screen.getByRole('heading', { level: 2, name: 'Agreed tai' })).toBeInTheDocument();
  });

  it('puts the aside on the title row, and two panels get their own title ids', () => {
    render(
      <>
        <Panel title="First" aside={<span>3 / 14</span>} />
        <Panel title="Second" />
      </>,
    );

    expect(screen.getByRole('region', { name: 'First' })).toHaveTextContent('3 / 14');
    expect(screen.getByRole('region', { name: 'Second' })).toBeInTheDocument();
  });

  it('PanelHint is a paragraph of muted text', () => {
    render(<PanelHint>Everything doubles.</PanelHint>);
    expect(screen.getByText('Everything doubles.').tagName).toBe('P');
  });
});
