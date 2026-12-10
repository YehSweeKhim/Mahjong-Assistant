import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  bringIn,
  burstCoins,
  coinToss,
  easeHeight,
  foldSection,
  countUp,
  flyCoins,
  stampSeal,
  flyToSlot,
  glideTo,
  haptic,
  reducedMotion,
  shrinkAway,
  slideAround,
  swapSmoothly,
} from './motion';

const preferReducedMotion = (reduce: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query.includes('reduce') }));
/** jsdom animates nothing, so stand in an animate() that finishes when told */
let finish: (() => void)[] = [];
const withAnimations = () => {
  HTMLElement.prototype.animate = function animate() {
    return { finished: new Promise<void>((resolve) => finish.push(resolve)), cancel() {} } as unknown as Animation;
  };
};
const finishAll = async () => {
  finish.splice(0).forEach((resolve) => resolve());
  await new Promise((r) => setTimeout(r, 0));
};

beforeEach(() => {
  finish = [];
  preferReducedMotion(false);
});
afterEach(() => {
  vi.unstubAllGlobals();
  delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
  document.body.innerHTML = '';
});

/** Jump every running GSAP animation to its end */
const landAll = () => gsap.globalTimeline.getChildren().forEach((t) => t.progress(1));
const nextFrame = () => new Promise((r) => requestAnimationFrame(r));

const element = () => document.body.appendChild(document.createElement('div'));
const tile = () => {
  const el = element();
  el.appendChild(document.createElement('img')).src = '/tile.webp';
  return el;
};

describe('reducedMotion', () => {
  it('follows the system setting', () => {
    expect(reducedMotion()).toBe(false);
    preferReducedMotion(true);
    expect(reducedMotion()).toBe(true);
  });
});

describe('shrinkAway: a copy of something being removed shrinks where it was', () => {
  const removable = () => {
    const el = element();
    el.dataset.flipId = 'wind-east-0';
    el.dataset.motion = 'newest-tile';
    el.appendChild(document.createElement('button')).textContent = 'East';
    return el;
  };

  it('shrinks a copy and leaves the real one untouched, so it can be removed at once', async () => {
    withAnimations();
    const el = removable();

    shrinkAway(el);

    const ghost = document.querySelector('[data-ghost]')!;
    expect(ghost).toHaveTextContent('East');
    expect(el.getAttribute('style')).toBeNull();
    await finishAll();
    expect(document.querySelector('[data-ghost]')).toBeNull();
  });

  it('makes a copy that nothing else can mistake for a tile in the hand', () => {
    withAnimations();

    shrinkAway(removable());

    const ghost = document.querySelector<HTMLElement>('[data-ghost]')!;
    expect(ghost.dataset.flipId).toBeUndefined();
    expect(ghost.dataset.motion).toBeUndefined();
    expect(ghost.inert).toBe(true);
    expect(ghost).toHaveAttribute('aria-hidden', 'true');
  });

  it('makes no copy under reduced motion, or where nothing can animate', () => {
    shrinkAway(removable());
    withAnimations();
    preferReducedMotion(true);
    shrinkAway(removable());

    expect(document.querySelector('[data-ghost]')).toBeNull();
  });
});

describe('flyToSlot: a copy of the tile arcs into its place', () => {
  it('flies a copy, hides the slot until it lands, then cleans up', () => {
    withAnimations();
    const from = tile();
    const to = element();

    flyToSlot(from, to);

    expect(document.querySelectorAll('[data-flight]')).toHaveLength(1);
    expect(to.style.visibility).toBe('hidden');
    landAll();
    expect(document.querySelector('[data-flight]')).toBeNull();
    expect(to.style.visibility).toBe('');
  });

  it('lands at the size of one tile, even when it is landing in a set of several', () => {
    withAnimations();
    const sized = (el: HTMLElement, width: number) => {
      el.getBoundingClientRect = () => ({
        left: 0,
        top: 0,
        width,
        height: width * 1.4,
        right: width,
        bottom: width * 1.4,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });
      return el;
    };
    const from = sized(tile(), 46);
    // a pong's mat: three 40 px tiles, so the mat is far wider than one
    const mat = sized(element(), 130);
    for (let i = 0; i < 3; i++) {
      const face = sized(mat.appendChild(document.createElement('span')), 40);
      face.className = 'tile';
      face.appendChild(document.createElement('img'));
    }

    flyToSlot(from, mat);
    const copy = document.querySelector('[data-flight]')!;
    landAll();

    expect(Number(gsap.getProperty(copy, 'scaleX'))).toBeCloseTo(40 / 46, 3);
  });

  it('does nothing under reduced motion, or with nowhere to land', () => {
    withAnimations();
    preferReducedMotion(true);
    flyToSlot(tile(), element());
    preferReducedMotion(false);
    flyToSlot(tile(), null);

    expect(document.querySelector('[data-flight]')).toBeNull();
  });
});

describe('slideAround: tiles already in the hand glide to their new places', () => {
  const inHand = () => {
    const el = element();
    el.dataset.flipId = 'circle-5-0';
    return el;
  };
  afterEach(() => vi.restoreAllMocks());

  it('makes the change at once, then slides from where the tiles were', async () => {
    withAnimations();
    inHand();
    const slide = vi.spyOn(Flip, 'from');
    const change = vi.fn();

    slideAround(change);

    expect(change).toHaveBeenCalledTimes(1);
    await nextFrame();
    expect(slide).toHaveBeenCalledTimes(1);
  });

  it('only makes the change under reduced motion', async () => {
    withAnimations();
    preferReducedMotion(true);
    inHand();
    const slide = vi.spyOn(Flip, 'from');
    const change = vi.fn();

    slideAround(change);
    await nextFrame();

    expect(change).toHaveBeenCalledTimes(1);
    expect(slide).not.toHaveBeenCalled();
  });
});

describe('glideTo: the page glides to something the app jumps to', () => {
  const target = () => {
    const el = element();
    el.scrollIntoView = vi.fn();
    return el;
  };

  it('glides with GSAP', () => {
    withAnimations();
    const el = target();
    const before = gsap.getTweensOf(window).length;

    glideTo(el);

    expect(gsap.getTweensOf(window).length).toBe(before + 1);
    expect(el.scrollIntoView).not.toHaveBeenCalled();
    gsap.killTweensOf(window);
  });

  it('jumps straight there under reduced motion', () => {
    withAnimations();
    preferReducedMotion(true);
    const el = target();

    glideTo(el);

    expect(el.scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'center' });
  });

  it('leaves it to the browser where nothing can animate', () => {
    const el = target();

    glideTo(el);

    expect(el.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' });
  });
});

describe('coinToss: the round coin flips when the round changes', () => {
  it('is quick, since going round the four winds means tapping it several times', () => {
    let took = 0;
    HTMLElement.prototype.animate = function animate(_: unknown, options?: number | KeyframeAnimationOptions) {
      took = (options as KeyframeAnimationOptions).duration as number;
      return { finished: new Promise<void>(() => {}), cancel() {} } as unknown as Animation;
    };

    coinToss(element());

    expect(took).toBeGreaterThan(0);
    expect(took).toBeLessThanOrEqual(300);
  });
});

describe('swapSmoothly: swapping one view for another without a snap', () => {
  const card = () => {
    const el = element();
    el.className = 'payout-col';
    return el;
  };

  it('makes the change at once, then eases the card to its new height', () => {
    withAnimations();
    const el = card();
    const change = vi.fn();

    swapSmoothly(change, '.payout-col');

    expect(change).toHaveBeenCalledTimes(1);
    expect(gsap.getTweensOf(el)).toHaveLength(1);
    gsap.killTweensOf(el);
  });

  it('only fades the card where it sits beside the page, since nothing is under it to move', () => {
    withAnimations();
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(min-width: 960px)' }));
    const el = card();

    swapSmoothly(() => {}, '.payout-col');

    const [tween] = gsap.getTweensOf(el);
    expect(tween?.vars).toHaveProperty('opacity');
    expect(tween?.vars).not.toHaveProperty('height');
    gsap.killTweensOf(el);
  });

  it('only makes the change under reduced motion', () => {
    withAnimations();
    preferReducedMotion(true);
    const el = card();
    const change = vi.fn();

    swapSmoothly(change, '.payout-col');

    expect(change).toHaveBeenCalledTimes(1);
    expect(gsap.getTweensOf(el)).toHaveLength(0);
  });
});

describe('the winning moment', () => {
  const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
  const amount = () => {
    const el = element();
    el.textContent = '$4.00';
    return el;
  };

  it('counts the money up from nothing and ends on the exact amount', () => {
    withAnimations();
    const el = amount();

    countUp(el, 400, money);

    expect(el.textContent).toBe('$0.00');
    landAll();
    expect(el.textContent).toBe('$4.00');
  });

  it('stamps the seal down onto the winning tile', () => {
    const animate = vi.fn(() => ({ finished: new Promise<void>(() => {}), cancel() {} }) as unknown as Animation);
    HTMLElement.prototype.animate = animate;

    stampSeal(element());

    expect(animate).toHaveBeenCalledTimes(1);
  });

  it('does none of it under reduced motion: the amount is simply there', () => {
    withAnimations();
    preferReducedMotion(true);
    const el = amount();

    countUp(el, 400, money);

    expect(el.textContent).toBe('$4.00');
    expect(gsap.getTweensOf(el)).toHaveLength(0);
  });
});

describe('flyCoins: an instant payout sends coins to the payout', () => {
  it('flies a few coins and clears them away', async () => {
    withAnimations();

    flyCoins(element(), element());

    expect(document.querySelectorAll('[data-coin]').length).toBeGreaterThan(3);
    await finishAll();
    expect(document.querySelector('[data-coin]')).toBeNull();
  });

  it('flies nothing under reduced motion, or with nowhere to go', () => {
    withAnimations();
    flyCoins(element(), null);
    preferReducedMotion(true);
    flyCoins(element(), element());

    expect(document.querySelector('[data-coin]')).toBeNull();
  });
});

describe('bringIn: what a change puts on screen eases in', () => {
  it('makes the change, then fades and lifts the new things in', () => {
    withAnimations();
    let added: HTMLElement | undefined;

    bringIn(() => (added = element()).classList.add('fresh'), '.fresh');

    expect(gsap.getTweensOf(added!)).toHaveLength(1);
    landAll();
    expect(added!.getAttribute('style') || '').toBe('');
  });

  it('only makes the change under reduced motion', () => {
    withAnimations();
    preferReducedMotion(true);
    const change = vi.fn();

    bringIn(change, '.fresh');

    expect(change).toHaveBeenCalledTimes(1);
  });
});

describe('foldSection: a section opens and shuts instead of snapping', () => {
  const section = () => {
    const el = element();
    el.className = 'ledger';
    return el;
  };

  it('opens by growing, with the change made first', () => {
    withAnimations();
    const el = section();
    const change = vi.fn();

    foldSection(change, '.ledger', true);

    expect(change).toHaveBeenCalledTimes(1);
    expect(gsap.getTweensOf(el)).toHaveLength(1);
    gsap.killTweensOf(el);
  });

  it('shuts by shrinking first, and only then makes the change', () => {
    withAnimations();
    section();
    const change = vi.fn();

    foldSection(change, '.ledger', false);

    expect(change).not.toHaveBeenCalled();
    landAll();
    expect(change).toHaveBeenCalledTimes(1);
  });

  it('just makes the change where nothing can animate', () => {
    section();
    const change = vi.fn();

    foldSection(change, '.ledger', false);

    expect(change).toHaveBeenCalledTimes(1);
  });
});

describe('easeHeight: a card grows into its new size instead of snapping', () => {
  const tall = (height: number) => {
    const el = element();
    Object.defineProperty(el, 'offsetHeight', { value: height });
    return el;
  };

  it('tweens from the height it had, and leaves no styles behind', () => {
    withAnimations();
    const el = tall(300);

    easeHeight(el, 100);

    expect(gsap.getTweensOf(el)).toHaveLength(1);
    expect(el.style.height).toBe('100px');
    landAll();
    expect(el.getAttribute('style') || '').toBe('');
  });

  it('does nothing when the height is the same, or under reduced motion', () => {
    withAnimations();
    const same = tall(300);
    easeHeight(same, 300);
    expect(gsap.getTweensOf(same)).toHaveLength(0);

    preferReducedMotion(true);
    const still = tall(300);
    easeHeight(still, 100);
    expect(gsap.getTweensOf(still)).toHaveLength(0);
  });
});

describe('burstCoins', () => {
  it('throws coins from a spot and clears them away', async () => {
    withAnimations();

    burstCoins(element());

    expect(document.querySelectorAll('[data-coin]').length).toBeGreaterThan(8);
    await finishAll();
    expect(document.querySelector('[data-coin]')).toBeNull();
  });

  it('throws nothing under reduced motion', () => {
    withAnimations();
    preferReducedMotion(true);
    burstCoins(element());
    expect(document.querySelector('[data-coin]')).toBeNull();
  });
});

describe('haptic', () => {
  it('gives a short tick, and a longer pattern for a win', () => {
    const vibrate = vi.fn();
    vi.stubGlobal('navigator', { vibrate });

    haptic('tick');
    haptic('win');

    expect(vibrate.mock.calls[0]?.[0]).toBe(10);
    expect(vibrate.mock.calls[1]?.[0]).toEqual([20, 40, 20, 40, 60]);
  });

  it('is silently ignored where the device cannot vibrate', () => {
    vi.stubGlobal('navigator', {});
    expect(() => haptic('tick')).not.toThrow();
  });
});
