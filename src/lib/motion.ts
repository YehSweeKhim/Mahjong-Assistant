// The app's scripted motion: a tile gliding into the rack and the others making room, things shrinking away,
// coins on a win, and the phone's haptic ticks. GSAP moves the tiles; the rest is plain Web Animations.
// Everything here does nothing under the system's reduced-motion setting (the CSS animations are switched off
// in motion.css), and where the browser can't animate, an action still happens, at once.
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { flushSync } from 'react-dom';
import { findTarget, MOTION } from './motionTargets';

gsap.registerPlugin(Flip, ScrollToPlugin);

/** The widths where the payout sits beside the page rather than above it (as in layout.css) */
const SIDE_BY_SIDE = '(min-width: 960px)';

/** Seconds a tile takes to get where it is going, whether it is arriving or making room */
const SLIDE = 0.32;

export const reducedMotion = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const canAnimate = (el: Element | null | undefined): el is HTMLElement =>
  el instanceof HTMLElement && typeof el.animate === 'function' && !reducedMotion();

const EASE = 'cubic-bezier(0.22, 0.8, 0.24, 1)';

/**
 * Shrink away a copy of something that is about to be removed. The real one can then go at once: waiting for an
 * animation first left tiles stuck shrunk (React reuses a tile's element for its identical twin) and let a
 * second quick tap remove the wrong one.
 */
export function shrinkAway(el: Element | null) {
  if (!canAnimate(el)) return;
  const box = el.getBoundingClientRect();
  const ghost = el.cloneNode(true) as HTMLElement;
  // Nothing that finds tiles in the hand, or can be tapped or read out, may mistake the copy for one
  delete ghost.dataset.flipId;
  delete ghost.dataset.motion;
  ghost.dataset.ghost = 'true';
  ghost.inert = true;
  ghost.setAttribute('aria-hidden', 'true');
  // Out of the rack, a set's tiles would lose their size (it comes from the rack's width), so fix each one
  [...el.children].forEach((child, i) => {
    (ghost.children[i] as HTMLElement).style.width = `${(child as HTMLElement).offsetWidth}px`;
  });
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${box.left}px`,
    top: `${box.top}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
    margin: '0',
    pointerEvents: 'none',
    zIndex: '70',
  });
  document.body.appendChild(ghost);
  const gone = ghost.animate(
    [
      { scale: '1', opacity: 1 },
      { scale: '0.3', opacity: 0 },
    ],
    { duration: 150, easing: 'ease-in', fill: 'forwards' },
  );
  void gone.finished.then(() => ghost.remove());
}

/** A copy of the tapped tile glides into its slot, which stays empty until the copy arrives. */
export function flyToSlot(source: Element | null, slot: Element | null) {
  if (!canAnimate(source) || !(slot instanceof HTMLElement)) return;
  const art = source.querySelector('img');
  if (!art) return;
  const from = source.getBoundingClientRect();
  // Land on one tile. A set's mat holds three or four, and scaling to the mat made a giant tile
  const to = (slot.querySelector('img')?.closest('.tile') ?? slot).getBoundingClientRect();
  const copy = art.cloneNode() as HTMLImageElement;
  copy.dataset.flight = 'true';
  copy.alt = '';
  copy.style.cssText = `position:fixed;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;object-fit:contain;pointer-events:none;z-index:80`;
  document.body.appendChild(copy);
  slot.style.visibility = 'hidden';
  const land = () => {
    copy.remove();
    slot.style.visibility = '';
  };
  gsap.set(copy, { transformOrigin: '0 0' });
  gsap
    .timeline({ defaults: { duration: SLIDE }, onComplete: land, onInterrupt: land })
    // Different easing each way bends the path into a gentle curve: it rises first, then settles across
    .to(copy, { x: to.left - from.left, ease: 'power1.inOut' }, 0)
    .to(copy, { y: to.top - from.top, ease: 'power2.out' }, 0)
    .to(copy, { scale: from.width ? to.width / from.width : 1, ease: 'power1.inOut' }, 0);
}

/**
 * Make a change to the hand, then slide whatever is still there from where it was to where it ends up. The hand
 * sorts itself, so without this the tiles after a new or removed one jump. Marked with `data-flip-id`.
 */
export function slideAround(change: () => void) {
  const tiles = [...document.querySelectorAll<HTMLElement>('[data-flip-id]')];
  if (!canAnimate(tiles[0])) return change();
  const before = Flip.getState(tiles);
  // Redraw now, so the tiles are in their new places to slide to
  flushSync(change);
  Flip.from(before, { targets: '[data-flip-id]', duration: SLIDE, ease: 'power2.out' });
}

/**
 * Scroll the page so something sits in the middle of the screen, easing in and out. Touching the page or the
 * wheel takes over at once. Only for the app's own jumps: scrolling by hand stays the browser's.
 */
export function glideTo(el: HTMLElement) {
  // Not every environment can scroll (tests have no layout), hence the ?.
  if (typeof el.animate !== 'function' || reducedMotion())
    return el.scrollIntoView?.({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' });
  const box = el.getBoundingClientRect();
  // Centred, but never tucked under the sticky top bar
  const offsetY = Math.max(76, (window.innerHeight - box.height) / 2);
  gsap.to(window, { duration: 0.7, ease: 'power3.inOut', overwrite: true, scrollTo: { y: el, offsetY, autoKill: true } });
}

/** Whether scripted motion can run at all, for changes whose elements may not exist yet */
const moving = () => canAnimate(document.body);

/** Make a change, then ease in whatever it put on screen: each match rises a little as it fades up, in quick turn. */
export function bringIn(change: () => void, selector: string) {
  if (!moving()) return change();
  flushSync(change);
  const entering = [...document.querySelectorAll(selector)];
  if (!entering.length) return;
  gsap.fromTo(
    entering,
    { opacity: 0, y: 14 },
    {
      opacity: 1,
      y: 0,
      duration: SLIDE,
      ease: 'power2.out',
      stagger: { amount: Math.min(0.18, entering.length * 0.05) },
      overwrite: true,
      clearProps: 'opacity,transform',
    },
  );
}

/** Open or shut a section by its height. Shutting makes the change only once it has closed. */
export function foldSection(change: () => void, selector: string, opening: boolean) {
  if (!moving()) return change();
  const shut = { height: 0, paddingTop: 0, paddingBottom: 0, opacity: 0, overflow: 'hidden' };
  // It moves the moment it's tapped and slows as it arrives. Easing in as well made the tap feel ignored, then
  // the section rushed. Shutting is a little quicker than opening
  const how = {
    duration: opening ? 0.42 : 0.3,
    ease: 'power3.out',
    clearProps: 'height,paddingTop,paddingBottom,opacity,overflow',
    overwrite: true,
  };
  if (opening) {
    flushSync(change);
    const el = document.querySelector(selector);
    if (el) gsap.from(el, { ...shut, ...how });
    return;
  }
  const el = document.querySelector(selector);
  if (!el) return change();
  gsap.to(el, {
    ...shut,
    ...how,
    clearProps: '',
    onComplete: () => {
      flushSync(change);
      gsap.set(el, { clearProps: 'height,paddingTop,paddingBottom,opacity,overflow' });
    },
  });
}

/** Something just changed size: ease it there from the height it had, so it unfolds (or folds) instead of snapping. */
export function easeHeight(el: Element | null, from: number) {
  if (!canAnimate(el)) return;
  const to = el.offsetHeight;
  if (!from || from === to) return;
  // Clipped while it moves, with its corners kept round at the cut
  gsap.fromTo(
    el,
    { height: from, overflow: 'hidden', borderRadius: 24 },
    { height: to, duration: 0.5, ease: 'power3.out', overwrite: true, clearProps: 'height,overflow,borderRadius' },
  );
}

/**
 * Swap one view for another, with whatever matches `fades` coming in softly. The element matching `resizes` is
 * the one that changes height: where the page is one column it eases to the new height, so what is under it
 * glides instead of snapping. Beside the page, on a wide screen, nothing is under it, and easing its height
 * only looked like it was shutting and opening, so there it just fades.
 */
export function swapSmoothly(change: () => void, resizes: string, fades?: string) {
  const old = document.querySelector<HTMLElement>(resizes);
  if (!canAnimate(old)) return change();
  const from = old.offsetHeight;
  flushSync(change);
  // The swap may have put a different element there
  const next = document.querySelector<HTMLElement>(resizes);
  if (!next) return;
  if (window.matchMedia?.(SIDE_BY_SIDE).matches) {
    gsap.fromTo(next, { opacity: 0.35 }, { opacity: 1, duration: SLIDE, overwrite: true, clearProps: 'opacity' });
  } else {
    gsap.fromTo(
      next,
      { height: from, overflow: 'hidden' },
      { height: next.offsetHeight, duration: SLIDE, ease: 'power2.inOut', overwrite: true, clearProps: 'height,overflow' },
    );
  }
  const entering = fades ? document.querySelectorAll(fades) : [];
  if (entering.length) gsap.fromTo(entering, { opacity: 0 }, { opacity: 1, duration: SLIDE, clearProps: 'opacity' });
}

/** The 胡 seal comes down on the winning tile like a rubber stamp. Only `scale` moves, so its own tilt stays. */
export function stampSeal(seal: Element | null) {
  if (!canAnimate(seal)) return;
  seal.animate(
    [
      { scale: '3.2', opacity: 0 },
      { scale: '0.8', opacity: 1, offset: 0.65 },
      { scale: '1.15', offset: 0.82 },
      { scale: '1', opacity: 1 },
    ],
    { duration: 480, delay: 150, easing: 'ease-in', fill: 'backwards' },
  );
}

/** The money rolls up from nothing, like a till. The text ends exactly as it started. */
export function countUp(el: Element | null, cents: number, format: (cents: number) => string) {
  if (!canAnimate(el)) return;
  const shown = { cents: 0 };
  const write = () => (el.textContent = format(Math.round(shown.cents)));
  write();
  gsap.to(shown, { cents, duration: 0.4, delay: 0.2, ease: 'power1.out', onUpdate: write, onComplete: write });
}

/** The Compass rim spins part of a turn and settles. */
export function spinRim(rim: Element | null) {
  if (!canAnimate(rim)) return;
  rim.animate([{ rotate: '-70deg' }, { rotate: '9deg', offset: 0.7 }, { rotate: '0deg' }], { duration: 650, easing: EASE });
}

/**
 * The round coin flips once, with a little hop. Quick, because changing the round can take several taps in a row.
 * Its resting transform is repeated in every frame.
 */
export function coinToss(coin: Element | null) {
  if (!canAnimate(coin)) return;
  const at = (lift: number, turn: number) => ({ transform: `translate(-50%, -50%) translateZ(${18 + lift}px) rotateY(${turn}deg)` });
  coin.animate([at(0, 0), { ...at(22, 180), offset: 0.5 }, at(0, 360)], { duration: 260, easing: 'ease-out' });
}

const COINS = 16;

/** Gold coins burst out of a spot and fall: the small celebration of a winning hand. */
export function burstCoins(origin: Element | null) {
  if (!canAnimate(origin)) return;
  const box = origin.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  for (let i = 0; i < COINS; i++) {
    const coin = document.createElement('span');
    coin.dataset.coin = 'true';
    coin.className = 'burst-coin';
    coin.style.left = `${x}px`;
    coin.style.top = `${y}px`;
    document.body.appendChild(coin);
    // Spread evenly round the circle, with a little variety so it doesn't look mechanical
    const angle = (i / COINS) * Math.PI * 2 + (i % 3) * 0.2;
    const reach = 70 + (i % 4) * 22;
    const dx = Math.cos(angle) * reach;
    const dy = Math.sin(angle) * reach - 40;
    const flight = coin.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.4) rotateY(0deg)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1) rotateY(360deg)`, opacity: 1, offset: 0.6 },
        { transform: `translate(calc(-50% + ${dx * 1.2}px), calc(-50% + ${dy + 120}px)) scale(0.8) rotateY(720deg)`, opacity: 0 },
      ],
      { duration: 900 + (i % 5) * 60, easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)', fill: 'forwards' },
    );
    void flight.finished.then(() => coin.remove());
  }
}

/**
 * A hand at the tai limit: coins rain down the screen, and a band of gold light sweeps twice across the card.
 */
export function bigWin(card: Element | null) {
  if (!canAnimate(card)) return;
  const shimmer = document.createElement('span');
  shimmer.dataset.shimmer = 'true';
  shimmer.className = 'win-shimmer';
  shimmer.setAttribute('aria-hidden', 'true');
  card.appendChild(shimmer);
  const sweep = shimmer.animate([{ backgroundPosition: '160% 0' }, { backgroundPosition: '-60% 0' }], {
    duration: 900,
    delay: 300,
    iterations: 2,
    easing: 'ease-in-out',
    fill: 'backwards',
  });
  void sweep.finished.then(() => shimmer.remove());

  for (let i = 0; i < 42; i++) {
    const coin = document.createElement('span');
    coin.dataset.coin = 'true';
    coin.className = 'burst-coin';
    // Spread across the width in a fixed scatter, so it looks random without leaving bare patches
    coin.style.left = `${((i * 37) % 100) + 1}vw`;
    coin.style.top = '-20px';
    document.body.appendChild(coin);
    const drift = ((i % 7) - 3) * 14;
    const fall = coin.animate(
      [
        { transform: 'translate(0, 0) rotateY(0deg)', opacity: 1 },
        { transform: `translate(${drift}px, ${window.innerHeight * 0.8}px) rotateY(720deg)`, opacity: 1, offset: 0.8 },
        { transform: `translate(${drift * 1.2}px, ${window.innerHeight + 40}px) rotateY(900deg)`, opacity: 0 },
      ],
      { duration: 1300 + (i % 6) * 120, delay: (i % 14) * 70, easing: 'cubic-bezier(0.4, 0.2, 0.8, 0.9)', fill: 'both' },
    );
    void fall.finished.then(() => coin.remove());
  }
}

/** Send the instant payout's coins to the payout: the top bar's amount if the card has scrolled away, else the card. */
export function coinsToPayout(from: Element | null) {
  flyCoins(from, findTarget(MOTION.pillPayout) ?? findTarget(MOTION.payoutCard));
}

/** A handful of coins arc from one spot to another, one after another. */
export function flyCoins(from: Element | null, to: Element | null) {
  if (!canAnimate(from) || !to) return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const start = { x: a.left + a.width / 2, y: a.top + a.height / 2 };
  const dx = b.left + b.width / 2 - start.x;
  const dy = b.top + b.height / 2 - start.y;
  for (let i = 0; i < 7; i++) {
    const coin = document.createElement('span');
    coin.dataset.coin = 'true';
    coin.className = 'burst-coin';
    coin.style.left = `${start.x}px`;
    coin.style.top = `${start.y}px`;
    document.body.appendChild(coin);
    // Each takes its own line, bowed up and to one side, so they don't travel as a single blob
    const sway = (i - 3) * 14;
    const flight = coin.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.5) rotateY(0deg)', opacity: 1 },
        {
          transform: `translate(calc(-50% + ${dx * 0.4 + sway}px), calc(-50% + ${dy * 0.4 - 60}px)) scale(1.15) rotateY(360deg)`,
          opacity: 1,
          offset: 0.5,
        },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.6) rotateY(720deg)`, opacity: 0.2 },
      ],
      { duration: 600, delay: i * 45, easing: 'cubic-bezier(0.35, 0.1, 0.4, 1)', fill: 'both' },
    );
    void flight.finished.then(() => coin.remove());
  }
}

/** A haptic tick on Android (a longer pattern for a win). Phones that can't vibrate ignore it. */
export function haptic(kind: 'tick' | 'win') {
  navigator.vibrate?.(kind === 'tick' ? 10 : [20, 40, 20, 40, 60]);
}
