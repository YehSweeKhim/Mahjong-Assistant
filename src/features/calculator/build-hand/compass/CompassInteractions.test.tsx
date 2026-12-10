import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';

let vibrate: ReturnType<typeof vi.fn>;
/** Which elements were animated, by their class */
let animated: string[] = [];
beforeEach(() => {
  vibrate = vi.fn();
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
  animated = [];
  HTMLElement.prototype.animate = function animate(this: HTMLElement) {
    animated.push(this.className);
    return { finished: new Promise<void>(() => {}), cancel() {} } as unknown as Animation;
  };
});
afterEach(() => {
  delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
  vi.unstubAllGlobals();
});

const open = () => render(<App storage={createMemoryStorage()} />);
const dial = () => {
  const el = screen.getByRole('radiogroup', { name: 'Your seat' });
  // a 136 px dial whose centre is at 68, 68 (jsdom has no layout)
  el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 136, height: 136, right: 136, bottom: 136, x: 0, y: 0, toJSON: () => ({}) });
  return el;
};
const seat = (name: string) => within(screen.getByRole('radiogroup', { name: 'Your seat' })).getByRole('radio', { name });
const needle = () => document.querySelector<HTMLElement>('.dial-needle')!.style.rotate;
const TOP = { clientX: 68, clientY: 14 };
const RIGHT = { clientX: 122, clientY: 68 };
const BOTTOM = { clientX: 68, clientY: 122 };
const LEFT = { clientX: 14, clientY: 68 };
const pointer = { pointerId: 1, pointerType: 'touch', button: 0 };

describe('Dragging the needle', () => {
  it('lights the seat under it with a tick, and letting go chooses that seat', () => {
    open();
    const d = dial();

    fireEvent.pointerDown(d, { ...pointer, ...RIGHT });
    fireEvent.pointerMove(d, { ...pointer, ...BOTTOM });

    expect(seat('South')).toHaveAttribute('data-lit');
    expect(seat('East')).toBeChecked(); // nothing chosen until you let go
    expect(needle()).toBe('180deg');
    expect(vibrate).toHaveBeenCalledWith(10);

    fireEvent.pointerUp(d, { ...pointer, ...BOTTOM });

    expect(seat('South')).toBeChecked();
    expect(seat('South')).not.toHaveAttribute('data-lit');
  });

  it('follows the finger between seats, ticking once at each one it reaches', () => {
    open();
    const d = dial();

    fireEvent.pointerDown(d, { ...pointer, ...RIGHT });
    fireEvent.pointerMove(d, { ...pointer, ...BOTTOM });
    fireEvent.pointerMove(d, { ...pointer, clientX: 70, clientY: 122 }); // still South
    fireEvent.pointerMove(d, { ...pointer, ...LEFT });

    expect(seat('West')).toHaveAttribute('data-lit');
    expect(vibrate).toHaveBeenCalledTimes(2);
    fireEvent.pointerUp(d, { ...pointer, ...LEFT });
    expect(seat('West')).toBeChecked();
  });

  it('does not count a wobbly tap as a drag, so tapping a seat still works', async () => {
    const user = userEvent.setup();
    open();
    const d = dial();

    fireEvent.pointerDown(d, { ...pointer, ...TOP });
    fireEvent.pointerMove(d, { ...pointer, clientX: 70, clientY: 15 });
    fireEvent.pointerUp(d, { ...pointer, clientX: 70, clientY: 15 });
    expect(seat('East')).toBeChecked();

    await user.click(seat('North'));
    expect(seat('North')).toBeChecked();
  });

  it('puts the needle back if the browser cancels the drag', () => {
    open();
    const d = dial();

    fireEvent.pointerDown(d, { ...pointer, ...RIGHT });
    fireEvent.pointerMove(d, { ...pointer, ...BOTTOM });
    fireEvent.pointerCancel(d, pointer);

    expect(seat('East')).toBeChecked();
    expect(needle()).toBe('90deg');
    expect(seat('South')).not.toHaveAttribute('data-lit');
  });
});

describe('Changing seat', () => {
  it('turns the needle the shortest way round', async () => {
    const user = userEvent.setup();
    open();
    expect(needle()).toBe('90deg');

    await user.click(seat('North'));
    expect(needle()).toBe('0deg');
    await user.click(seat('West'));
    expect(needle()).toBe('-90deg');
  });

  it('spins the rim, leaving the chosen gem to grow smoothly by itself', async () => {
    const user = userEvent.setup();
    open();
    expect(animated).not.toContain('dial-rim'); // nothing on first showing it

    await user.click(seat('South'));

    expect(animated).toContain('dial-rim');
    // a second, scripted animation on the gem would fight its CSS growth and make it jump
    expect(animated.some((c) => c.includes('seat-s'))).toBe(false);
  });

  it('does none of it under reduced motion', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') }));
    open();

    await user.click(seat('South'));

    expect(animated).not.toContain('dial-rim');
    expect(needle()).toBe('180deg'); // it still points at your seat
  });
});

describe('Changing round', () => {
  it('flips the brass coin like a coin toss', async () => {
    const user = userEvent.setup();
    open();
    expect(animated).not.toContain('round-coin');

    await user.click(screen.getByRole('button', { name: /^Round wind: East/ }));

    expect(animated).toContain('round-coin');
  });
});

describe('Under a mouse', () => {
  const lean = () => dial().style.getPropertyValue('--lean-y');

  it('the dial tilts toward the pointer, and rests again when it leaves', () => {
    open();

    fireEvent.pointerMove(dial(), { pointerType: 'mouse', ...RIGHT });
    expect(lean()).not.toBe('');
    expect(lean()).not.toBe('0deg');

    fireEvent.pointerLeave(dial(), { pointerType: 'mouse' });
    expect(lean()).toBe('');
  });

  it('does not tilt for a finger, or under reduced motion', () => {
    open();
    fireEvent.pointerMove(dial(), { pointerType: 'touch', ...RIGHT });
    expect(lean()).toBe('');

    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') }));
    act(() => {
      fireEvent.pointerMove(dial(), { pointerType: 'mouse', ...RIGHT });
    });
    expect(lean()).toBe('');
  });
});

describe('The seats from the keyboard', () => {
  it('are one tab stop, and the arrow keys move the choice round the dial', async () => {
    const user = userEvent.setup();
    open();
    const seats = within(screen.getByRole('radiogroup', { name: 'Your seat' })).getAllByRole('radio');
    expect(seats.filter((s) => s.tabIndex === 0)).toEqual([seat('East')]);

    seat('East').focus();
    await user.keyboard('{ArrowRight}');
    expect(seat('South')).toBeChecked();
    expect(seat('South')).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(seat('West')).toBeChecked();
    await user.keyboard('{ArrowLeft}{ArrowUp}');
    expect(seat('East')).toBeChecked();
    await user.keyboard('{ArrowLeft}');
    expect(seat('North')).toBeChecked();
  });
});
