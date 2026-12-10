import { cn } from '@/lib/utils';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { WIND_LABELS, WINDS, type Wind } from '@/rules';
import { coinToss, haptic, reducedMotion, spinRim } from '@/lib/motion';
import { angleFrom, BEARING, nearestWind, turnTo, turnToward } from './compassMath';

interface Props {
  seatWind: Wind;
  roundWind: Wind;
  onSeatChange: (wind: Wind) => void;
  onRoundChange: (wind: Wind) => void;
}

/** Where each wind sits on the dial, as its class in compass.css names it */
const POSITION: Record<Wind, string> = { east: 'e', south: 's', west: 'w', north: 'n' };

/** A pointer that moves less than this was tapping, not dragging */
const DRAG_FROM_PX = 6;
/** How far the dial leans toward a mouse */
const LEAN_DEGREES = 9;

/** The next wind `step` places on, clockwise: East, South, West, North */
const windAfter = (wind: Wind, step: number): Wind => WINDS[(WINDS.indexOf(wind) + step + WINDS.length) % WINDS.length] ?? 'east';

/** Where a pointer is from the middle of the dial, in pixels and as a share of its half-width */
function fromCentre(dial: HTMLElement, event: { clientX: number; clientY: number }) {
  const box = dial.getBoundingClientRect();
  const dx = event.clientX - (box.left + box.width / 2);
  const dy = event.clientY - (box.top + box.height / 2);
  return { dx, dy, x: box.width ? dx / (box.width / 2) : 0, y: box.height ? dy / (box.height / 2) : 0 };
}

/**
 * The luopan (羅盤): tap a seat medallion for your seat, or drag the needle round to it; tap the brass centre
 * coin to move the round on. It behaves like an object: the needle springs the shortest way round, a change of
 * seat spins the rim and sends a ripple out, a change of round tosses the coin, and it leans toward a mouse.
 */
export function Compass({ seatWind, roundWind, onSeatChange, onRoundChange }: Props) {
  const needleId = useId();
  const dialRef = useRef<HTMLDivElement>(null);
  const round = WIND_LABELS[roundWind];

  // The needle's angle counts on past 360, so it always turns the shortest way to the next seat
  const [needle, setNeedle] = useState({ seat: seatWind, angle: BEARING[seatWind] });
  if (needle.seat !== seatWind) setNeedle({ seat: seatWind, angle: turnTo(needle.angle, seatWind) });

  /** While the needle is being dragged: where it points, and the seat that would be chosen */
  const [drag, setDrag] = useState<{ angle: number; wind: Wind }>();
  const press = useRef<{ x: number; y: number; dragging: boolean; over: Wind }>(undefined);
  // A drag that ends on a medallion would also click it
  const justDragged = useRef(false);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    press.current = { x: event.clientX, y: event.clientY, dragging: false, over: seatWind };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const dial = event.currentTarget;
    const { dx, dy, x, y } = fromCentre(dial, event);
    const held = press.current;
    if (!held) {
      // Only a mouse hovers: the dial leans toward it and the shine follows
      if (event.pointerType !== 'mouse' || reducedMotion()) return;
      dial.style.setProperty('--lean-x', `${-y * LEAN_DEGREES}deg`);
      dial.style.setProperty('--lean-y', `${x * LEAN_DEGREES}deg`);
      dial.style.setProperty('--shine-x', `${x * 10}px`);
      dial.style.setProperty('--shine-y', `${y * 10}px`);
      return;
    }
    if (!held.dragging) {
      if (Math.hypot(event.clientX - held.x, event.clientY - held.y) < DRAG_FROM_PX) return;
      held.dragging = true;
      dial.setPointerCapture?.(event.pointerId);
    }
    const angle = turnToward(drag?.angle ?? needle.angle, angleFrom(dx, dy));
    const wind = nearestWind(angle);
    if (wind !== held.over) {
      held.over = wind;
      haptic('tick');
    }
    setDrag({ angle, wind });
  };

  const endDrag = (choose: boolean) => {
    const held = press.current;
    press.current = undefined;
    if (!held?.dragging || !drag) return;
    justDragged.current = true;
    window.setTimeout(() => (justDragged.current = false), 0);
    if (choose) {
      // Start the spring from where the finger let go
      setNeedle({ seat: seatWind, angle: drag.wind === seatWind ? turnTo(drag.angle, seatWind) : drag.angle });
      if (drag.wind !== seatWind) onSeatChange(drag.wind);
    }
    setDrag(undefined);
  };

  const onPointerLeave = () => {
    ['--lean-x', '--lean-y', '--shine-x', '--shine-y'].forEach((name) => dialRef.current?.style.removeProperty(name));
  };

  const onSeatKeyDown = (event: KeyboardEvent) => {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = windAfter(seatWind, step);
    onSeatChange(next);
    dialRef.current?.querySelector<HTMLElement>(`.seat-${POSITION[next]}`)?.focus();
  };

  const shownSeat = useRef(seatWind);
  useEffect(() => {
    if (shownSeat.current === seatWind) return;
    shownSeat.current = seatWind;
    const dial = dialRef.current;
    spinRim(dial?.querySelector('.dial-rim') ?? null);
  }, [seatWind]);

  const shownRound = useRef(roundWind);
  useEffect(() => {
    if (shownRound.current === roundWind) return;
    shownRound.current = roundWind;
    coinToss(dialRef.current?.querySelector('.round-coin') ?? null);
  }, [roundWind]);

  return (
    <div className="compass-slot" data-pill-target="compass">
      <div className="dial-stage">
        <div
          ref={dialRef}
          className="dial"
          data-seat={seatWind}
          data-dragging={drag ? true : undefined}
          role="radiogroup"
          aria-label="Your seat"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => endDrag(true)}
          onPointerCancel={() => endDrag(false)}
          onPointerLeave={onPointerLeave}
          onClickCapture={(event) => {
            if (justDragged.current) event.stopPropagation();
          }}
        >
          <span className="dial-rim" aria-hidden="true" />
          <span className="dial-ring" aria-hidden="true" />
          <span className="dial-face" aria-hidden="true" />
          <span className="dial-gloss" aria-hidden="true" />
          <span className="dial-needle" style={{ rotate: `${drag?.angle ?? needle.angle}deg` }} aria-hidden="true">
            <svg viewBox="0 0 128 128">
              <defs>
                <linearGradient id={needleId} x1="0" x2="1">
                  <stop offset="0" stopColor="#E86A5C" />
                  <stop offset=".5" stopColor="#C23B2E" />
                  <stop offset="1" stopColor="#7E1F17" />
                </linearGradient>
              </defs>
              <path d="M64 64 68 70 64 92 60 70Z" fill="#1A1512" stroke="#D4A63F" strokeWidth=".5" />
              <path d="M64 28 68.5 58 64 64 59.5 58Z" fill={`url(#${needleId})`} stroke="#D4A63F" strokeWidth=".5" />
            </svg>
          </span>
          {WINDS.map((wind) => {
            const { name, zh } = WIND_LABELS[wind];
            const position = POSITION[wind];
            const checked = wind === seatWind;
            return (
              <button
                key={wind}
                type="button"
                role="radio"
                aria-checked={checked}
                aria-label={name}
                title={`${name} seat`}
                // One tab stop for the group; the arrow keys move between the seats
                tabIndex={checked ? 0 : -1}
                data-lit={drag?.wind === wind || undefined}
                className={cn('seat-medallion', `seat-${position}`, checked && 'active')}
                onClick={() => onSeatChange(wind)}
                onKeyDown={onSeatKeyDown}
              >
                {zh}
              </button>
            );
          })}
          <button
            type="button"
            className="round-coin"
            aria-label={`Round wind: ${round.name}. Change round`}
            title={`${round.name} round`}
            onClick={() => onRoundChange(windAfter(roundWind, 1))}
          >
            {round.zh}
          </button>
        </div>
      </div>
    </div>
  );
}
