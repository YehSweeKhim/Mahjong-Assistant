// @vitest-environment node
import { describe, expect, it } from 'vitest';

const sources = import.meta.glob<string>(['../**/*.tsx', '!../**/*.test.tsx'], { query: '?raw', import: 'default', eager: true });

/** Drawings with colours of their own, which no other part of the app shares: the logo and the Compass needle */
const ARTWORK = ['../components/display/icons.tsx', '../features/calculator/build-hand/compass/Compass.tsx'];

describe('Colours are named in one place', () => {
  it('no screen types a colour code of its own (add it to the palette in palette.css instead)', () => {
    const typed = Object.entries(sources)
      .filter(([file]) => !ARTWORK.includes(file))
      .flatMap(([file, code]) => [...code.matchAll(/#[0-9a-f]{6}\b/gi)].map((match) => `${file}: ${match[0]}`));

    expect(typed).toEqual([]);
  });
});
