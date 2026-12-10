import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

function Broken(): never {
  throw new Error('boom');
}

describe('ErrorBoundary: a crash shows a way back, not a blank screen', () => {
  afterEach(() => vi.restoreAllMocks());

  it('shows the app when nothing is wrong', () => {
    render(
      <ErrorBoundary>
        <p>The app</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText('The app')).toBeInTheDocument();
  });

  it('says what happened when something crashes, and offers to start again', async () => {
    // React reports the crash on the console, which is expected here
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const reload = vi.fn();
    const user = userEvent.setup();
    render(
      <ErrorBoundary onReload={reload}>
        <Broken />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Oops, someone flipped the table');
    expect(screen.getByRole('alert')).toHaveTextContent('Your stakes and house rules are still saved');

    await user.click(screen.getByRole('button', { name: 'Shuffle and start again' }));
    expect(reload).toHaveBeenCalledOnce();
  });
});
