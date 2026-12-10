// Renders the app icons from public/favicon.svg (the 發 tile) with headless Chrome, so the PNGs can be
// made again if the tile changes. Run: node scripts/make-icons.mjs
// The 發 is drawn with the system's serif font, so run it where one is installed (Songti SC on macOS).
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const JADE = '#1F5A4F';
const tile = readFileSync('public/favicon.svg', 'utf8');
mkdirSync('public/icons', { recursive: true });

/** `height`: how much of the square the tile fills. A maskable icon keeps it inside the middle, which launchers may crop to a circle. */
const ICONS = [
  { file: 'icon-192.png', size: 192, height: 0.94, background: 'transparent' },
  { file: 'icon-512.png', size: 512, height: 0.94, background: 'transparent' },
  { file: 'icon-maskable-512.png', size: 512, height: 0.62, background: JADE },
  { file: 'apple-touch-icon.png', size: 180, height: 0.76, background: JADE },
];

const work = mkdtempSync(join(tmpdir(), 'mahjong-icons-'));
try {
  for (const { file, size, height, background } of ICONS) {
    const page = join(work, 'icon.html');
    writeFileSync(
      page,
      `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:${size}px;height:${size}px;background:${background}}body{display:flex;align-items:center;justify-content:center}svg{height:${height * 100}%;width:auto}</style>${tile}`,
    );
    const out = resolve('public/icons', file);
    const result = spawnSync(
      CHROME,
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--default-background-color=00000000',
        `--user-data-dir=${join(work, 'profile')}`,
        `--window-size=${size},${size}`,
        `--screenshot=${out}`,
        `file://${page}`,
      ],
      { stdio: 'ignore', timeout: 60_000 },
    );
    if (result.error) throw result.error;
    // Chrome can start and still fail, which would leave the old icon in place
    if (result.status !== 0) throw new Error(`Chrome failed to make ${file} (exit code ${result.status ?? result.signal})`);
    console.log('wrote public/icons/' + file);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
