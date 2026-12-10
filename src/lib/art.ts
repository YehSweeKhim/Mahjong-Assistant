// The art bundled from src/assets, made by scripts/process-tiles.py. Bundled, so each file gets a
// content-hashed URL: a re-rendered tile shows up without a hard refresh.

import type { WinMethod } from '@/rules';

/** File name without folder or extension -> URL, e.g. "char-3" -> "/assets/char-3-1a2b3c.webp" */
const byName = (files: Record<string, string>): Record<string, string> =>
  Object.fromEntries(Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -'.webp'.length), url]));

const TILES = byName(import.meta.glob<string>('../assets/tiles/**/*.webp', { eager: true, query: '?url', import: 'default' }));
const WIN_METHODS = byName(import.meta.glob<string>('../assets/win-method/*.webp', { eager: true, query: '?url', import: 'default' }));

/** The face of a tile by its name, e.g. "char-3", "wind-east", "flower-red-1" */
export function tileUrl(name: string): string | undefined {
  return TILES[name];
}

/** The picture for winning by a discard or a self-draw */
export function winMethodUrl(method: WinMethod): string | undefined {
  return WIN_METHODS[method === 'selfDraw' ? 'self-draw' : 'discard'];
}
