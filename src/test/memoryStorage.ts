import type { SettingsStorage } from '@/lib/deviceSettings';

/** Device settings storage that lives in memory, so tests never touch localStorage */
export function createMemoryStorage(initial: string | null = null): SettingsStorage {
  let value = initial;
  return {
    read: () => value,
    write: (next) => {
      value = next;
    },
  };
}
