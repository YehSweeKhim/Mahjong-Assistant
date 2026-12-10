// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryStorage } from '@/test/memoryStorage';
import { createLocalStorageAdapter, loadDeviceSettings, NEW_GAME_AFTER_MS, saveDeviceSettings } from './deviceSettings';

const HOUR = 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 10, 20);

const savedInTheSouthRound = () => {
  const storage = createMemoryStorage();
  saveDeviceSettings(storage, { ...loadDeviceSettings(storage, NOW), stakesId: 'p1.00', roundWind: 'south' }, NOW);
  return storage;
};

describe('the Round Wind: kept during a game, back to East for a new one', () => {
  it('starts a first visit at East', () => {
    expect(loadDeviceSettings(createMemoryStorage(), NOW).roundWind).toBe('east');
  });

  it('is kept when the page reloads mid-game', () => {
    expect(loadDeviceSettings(savedInTheSouthRound(), NOW + HOUR).roundWind).toBe('south');
  });

  it('goes back to East after 6 hours away, keeping the rest of the table settings', () => {
    expect(NEW_GAME_AFTER_MS).toBe(6 * HOUR);

    const later = loadDeviceSettings(savedInTheSouthRound(), NOW + 7 * HOUR);

    expect(later.roundWind).toBe('east');
    expect(later.stakesId).toBe('p1.00');
  });

  it('goes back to East for a round saved with no time on it, by an earlier version', () => {
    expect(loadDeviceSettings(createMemoryStorage(JSON.stringify({ roundWind: 'north' })), NOW).roundWind).toBe('east');
  });
});

describe('saving on the phone', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('keeps what is written', () => {
    const saved = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => saved.set(key, value) },
    });
    const storage = createLocalStorageAdapter();

    storage.write('my settings');

    expect(storage.read()).toBe('my settings');
  });

  it('carries on with the default settings when the phone blocks saving, as private browsing can', () => {
    const blocked = () => {
      throw new Error('The operation is insecure');
    };
    vi.stubGlobal('window', { localStorage: { getItem: blocked, setItem: blocked } });
    const storage = createLocalStorageAdapter();

    expect(() => saveDeviceSettings(storage, loadDeviceSettings(storage, NOW), NOW)).not.toThrow();
    expect(storage.read()).toBeNull();
    expect(loadDeviceSettings(storage, NOW).roundWind).toBe('east');
  });
});
