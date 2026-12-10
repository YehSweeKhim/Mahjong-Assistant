import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SlidingThumb } from './SlidingThumb';

// jsdom has no layout; give every element a width so the thumb can measure
beforeEach(() => Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 80 }));
afterEach(() => delete (HTMLElement.prototype as unknown as Record<string, unknown>).offsetWidth);

function Control({ chosen }: { chosen?: 'one' | 'two' }) {
  return (
    <div data-testid="track">
      <SlidingThumb selector="[data-on]" />
      <button type="button" data-on={chosen === 'one' || undefined}>
        One
      </button>
      <button type="button" data-on={chosen === 'two' || undefined}>
        Two
      </button>
    </div>
  );
}

describe('SlidingThumb', () => {
  it('takes the size of the chosen option, and marks the control ready', () => {
    const { getByTestId } = render(<Control chosen="one" />);

    expect(getByTestId('track')).toHaveAttribute('data-thumb', 'ready');
    expect((getByTestId('track').firstElementChild as HTMLElement).style.width).toBe('80px');
  });

  it('goes away when nothing is chosen, as on a page the nav has no tab for', () => {
    const { getByTestId, rerender } = render(<Control chosen="one" />);

    rerender(<Control />);

    expect(getByTestId('track')).not.toHaveAttribute('data-thumb');
  });

  it('watches the control for size changes once, however often it redraws', () => {
    const made = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor() {
          made();
        }
        observe() {}
        disconnect() {}
      },
    );
    const { rerender } = render(<Control chosen="one" />);

    rerender(<Control chosen="two" />);
    rerender(<Control chosen="one" />);

    expect(made).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});
