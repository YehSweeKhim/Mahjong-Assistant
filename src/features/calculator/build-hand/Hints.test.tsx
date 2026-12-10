import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { createMemoryStorage } from '@/test/memoryStorage';
import { addTiles, openTableSettings, type User } from '@/test/test-utils';

const flowers = () => screen.getByRole('region', { name: 'Flowers & animals' });
const picker = () => screen.getByRole('region', { name: /^Add a / });
const mode = (user: User, name: string) => user.click(within(picker()).getByRole('tab', { name }));
const PAIRS = /Paid instantly: both your flowers \(the 1s\), four flowers of one colour, cat with rat, or rooster with centipede/;
const PING_HU = /Any flower or animal drops Ping Hu \(平胡\) from 4 tai to 1/;
const MEN_QING = /Claiming a discard for this loses your Men Qing \(门清\) bonus/;
/** A hint by its whole line: the Chinese sits in its own span */
const hint = (words: RegExp) => (_: string, element: Element | null) => element?.tagName === 'P' && words.test(element.textContent ?? '');
/** The tests load no CSS, so go by the class that hides it */
const showing = (words = MEN_QING) => !within(picker()).getByText(hint(words)).classList.contains('invisible');
const CONCEALED = /Drew all four yourself\? Use Concealed Gang/;

async function chi(user: User, run: string) {
  await mode(user, 'Chi');
  await user.click(within(picker()).getAllByRole('button', { name: run })[0]!);
}

describe('Hints while building a hand', () => {
  it('always says which flowers and animals pay instantly', () => {
    render(<App storage={createMemoryStorage()} />);

    expect(within(flowers()).getByText(hint(PAIRS))).toBeVisible();
  });

  it('names your own flowers by your seat on the Compass', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);

    await user.click(screen.getByRole('radio', { name: /West/ }));

    expect(within(flowers()).getByText(hint(/both your flowers \(the 3s\)/))).toBeVisible();
  });

  it('warns about Ping Hu once you have two Chis and a flower or animal', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await chi(user, 'Chi 1-2-3 Circles');
    await user.click(within(flowers()).getByRole('button', { name: /^Cat/ }));
    expect(within(flowers()).queryByText(hint(PING_HU))).not.toBeInTheDocument();

    await chi(user, 'Chi 4-5-6 Bamboo');

    expect(within(flowers()).getByText(hint(PING_HU))).toBeVisible();
  });

  it('says nothing about Ping Hu once a Pong has ruled it out', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await chi(user, 'Chi 1-2-3 Circles');
    await chi(user, 'Chi 4-5-6 Bamboo');
    await user.click(within(flowers()).getByRole('button', { name: /^Cat/ }));
    await mode(user, 'Pong');
    await user.click(within(picker()).getByRole('button', { name: 'Pong of East wind' }));

    expect(within(flowers()).queryByText(hint(PING_HU))).not.toBeInTheDocument();
  });

  it('warns that claiming loses Men Qing while adding a Chi or Pong, and not otherwise', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    expect(showing()).toBe(false);

    for (const name of ['Chi', 'Pong']) {
      await mode(user, name);
      expect(showing()).toBe(true);
    }
    await mode(user, 'Concealed Gang');
    expect(showing()).toBe(false);
  });

  it('leaves Men Qing out at a table that does not play it', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    await openTableSettings(user);
    await user.click(screen.getByRole('switch', { name: /Men Qing/ }));
    await user.click(screen.getByRole('button', { name: 'Calculate' }));
    await mode(user, 'Pong');

    expect(within(picker()).queryByText(hint(MEN_QING))).not.toBeInTheDocument();
  });

  it('while adding a Gang, says a concealed one pays double', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage()} />);
    expect(showing(CONCEALED)).toBe(false);

    await mode(user, 'Gang');

    expect(showing(CONCEALED)).toBe(true);
    expect(showing()).toBe(false);
  });

  it('points out the hand you are close to as you add tiles', async () => {
    const user = userEvent.setup();
    render(<App storage={createMemoryStorage(JSON.stringify({ houseRules: { sevenPairs: true } }))} />);

    await addTiles(user, ['1 Characters', '1 Characters', '3 Characters', '3 Characters', '5 Circles', '5 Circles']);
    await addTiles(user, ['7 Circles', '7 Circles', '9 Bamboo', '9 Bamboo']);

    expect(showing(/You have 5 pairs/)).toBe(true);
  });
});
