// What How to play shows, and how its cards look: the tab uses them, and so does a search
import { GUIDE_ENTRIES } from '@/rules';

export const HOW_TO_PLAY = GUIDE_ENTRIES.filter((e) => e.category === 'howToPlay');
export const TIPS = GUIDE_ENTRIES.filter((e) => e.category === 'tips');

// The same title as a Panel's, so these cards match Table settings
export const HOW_TITLE = 'mb-3 flex items-center gap-2.5 font-display text-[19px] leading-[1.2] font-bold tracking-[-0.015em]';
export const HOW_CARD = 'rounded-panel bg-card p-5 shadow-surface max-tablet:px-3.5 max-tablet:py-4';
