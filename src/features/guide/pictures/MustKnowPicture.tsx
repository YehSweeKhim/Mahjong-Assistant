import { WithZh } from '@/components/display/WithZh';
import type { TileId } from '@/rules';
import { Tile } from '@/components/tiles/Tile';
import { cn } from '@/lib/utils';
import { GUIDE_TILE } from './guideTileSize';

/** Some tiles with what they are written under them, or a sign between two such groups */
type Part = { label: string; tiles: TileId[] } | '+' | '=' | '→' | 'or';

interface Case {
  /** Whether this way works */
  counts: boolean;
  /** What the picture shows, in a few words */
  title: string;
  parts: Part[];
}

/** By rule id: the case that works, then the one that doesn't, as the Important note says in words */
const CASES: Record<string, Case[]> = {
  'ping-hu': [
    {
      counts: true,
      title: 'Two different tiles can win it',
      parts: [
        { label: 'You have', tiles: ['circle-4', 'circle-5'] },
        '→',
        { label: 'Win with a 3', tiles: ['circle-3'] },
        'or',
        { label: 'a 6', tiles: ['circle-6'] },
      ],
    },
    {
      counts: false,
      title: 'Only one tile can win it',
      parts: [{ label: 'You have', tiles: ['circle-4', 'circle-6'] }, '→', { label: 'Only a 5 wins', tiles: ['circle-5'] }],
    },
  ],
  'seven-pairs': [
    {
      counts: true,
      title: 'Two different pairs',
      parts: [
        { label: 'One pair', tiles: ['wind-east', 'wind-east'] },
        '+',
        { label: 'Another pair', tiles: ['dragon-red', 'dragon-red'] },
      ],
    },
    {
      counts: false,
      title: 'Four of one tile isn’t two pairs',
      parts: [{ label: 'The same tile four times', tiles: ['circle-5', 'circle-5', 'circle-5', 'circle-5'] }],
    },
  ],
  'hidden-treasure': [
    {
      counts: true,
      title: 'The thrown tile makes your pair',
      parts: [
        { label: 'You have', tiles: ['circle-5'] },
        '+',
        { label: 'Thrown', tiles: ['circle-5'] },
        '=',
        { label: 'A pair', tiles: ['circle-5', 'circle-5'] },
      ],
    },
    {
      counts: false,
      title: 'The thrown tile makes a Pong',
      parts: [
        { label: 'You have', tiles: ['circle-5', 'circle-5'] },
        '+',
        { label: 'Thrown', tiles: ['circle-5'] },
        '=',
        { label: 'A Pong 碰', tiles: ['circle-5', 'circle-5', 'circle-5'] },
      ],
    },
  ],
};

export function MustKnowPicture({ id }: { id: string }) {
  const cases = CASES[id];
  if (!cases) return null;
  return (
    // Under the words, in line with them (past the icon): each case on a white card of its own
    <div className="mt-2.5 ml-[26px] flex flex-wrap gap-2 max-phone:ml-0">
      {cases.map(({ counts, title, parts }) => (
        <figure className="m-0 flex min-w-0 flex-col gap-2 rounded-[10px] bg-card px-3 py-2.5 max-phone:w-full" key={title}>
          <figcaption className="flex items-center gap-1.5 text-[12.5px] leading-[1.35] text-foreground">
            <span
              className={cn(
                'inline-flex size-[18px] shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold text-white',
                counts ? 'bg-success' : 'bg-primary',
              )}
              aria-hidden="true"
            >
              {counts ? '✓' : '✕'}
            </span>
            <span>
              <strong className="font-extrabold">{counts ? 'Counts: ' : 'Doesn’t count: '}</strong>
              <span>{title}</span>
            </span>
          </figcaption>
          <span className="flex items-start gap-2">
            {parts.map((part, i) =>
              typeof part === 'string' ? (
                // Level with the middle of the tiles, not of the tiles and their label
                <span className="flex h-10 items-center text-[14px] font-extrabold text-muted-foreground" key={i}>
                  {part}
                </span>
              ) : (
                <span className="flex flex-col items-center gap-1" key={i}>
                  <span className="flex gap-px" aria-hidden="true">
                    {part.tiles.map((tile, t) => (
                      <span className={GUIDE_TILE} key={t}>
                        <Tile id={tile} />
                      </span>
                    ))}
                  </span>
                  <span className="max-w-[90px] text-center text-[11.5px] leading-[1.25] font-semibold text-muted-foreground">
                    <WithZh>{part.label}</WithZh>
                  </span>
                </span>
              ),
            )}
          </span>
        </figure>
      ))}
    </div>
  );
}
