import type { ReactNode } from 'react';

/** The title and one line of lead-in at the top of a page. */
export function PageHeader({ title, lede }: { title: string; lede: ReactNode }) {
  return (
    <header className="mt-1 mb-5 max-w-[62ch]">
      <h1 className="mb-2.5 font-display text-[clamp(32px,4.5vw,48px)] leading-none font-extrabold tracking-[-0.035em]">{title}</h1>
      <p className="text-[16px] leading-[1.5] text-muted-foreground">{lede}</p>
    </header>
  );
}
