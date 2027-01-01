import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import type { StageEnv } from '@zero1/engine-sdk';
import { cx } from '@zero1/ui';
import { formOf, type Colour } from './forms.ts';
import { wrap, type Point, type Pose } from './geometry.ts';
import type { Plan } from './layout.ts';
import type { Part } from './puzzle.ts';
import { Toy } from './Toy.tsx';

/** Pixels that a finger may tremble before a tap becomes a drag. */
const TREMBLE = 7;
/** A finger hides what is below it, so a piece floats a little above it. */
const ABOVE_FINGER = 22;

export interface PieceProps {
  part: Part;
  label: string;
  pose: Pick<Pose, 'turn' | 'flip'>;
  paint: Colour;
  plan: Plan;
  /** The place of its middle on the stage, in pixels. */
  at: Point;
  /** Pieces in the tray are smaller. */
  scale: number;
  layer: number;
  /** It lies in the figure. */
  flat: boolean;
  /** It floats over the board, held by keys. */
  floats: boolean;
  /** `chosen`: the next tap on the board moves it. `hint`: help is about this one. `away`: it blocks the others. */
  mark: 'chosen' | 'hint' | 'away' | null;
  /** It has found its own place for good. */
  isLocked: boolean;
  isActive: boolean;
  /** Goes up when a tap or a key has sent it to a place where it does not fit. */
  refusals: number;
  /** The picture is finished without it. */
  isLeftOver: boolean;
  /** Its number, so that a finished picture changes its colours piece by piece. */
  order: number;
  /** Touching this many pixels beside it still counts. */
  reach: number;
  env: Pick<StageEnv, 'speed' | 'reducedMotion'>;
  onTap(id: string): void;
  onPick(id: string): void;
  /** Where it is being dragged to. */
  onDrag(id: string, at: Point): void;
  /** Returns false when it does not belong there. */
  onDrop(id: string, at: Point | null): boolean;
  onKey(id: string, event: KeyboardEvent): void;
  onBlur(id: string): void;
}

interface Hold {
  pointer: number;
  from: Point;
  /** From the finger to the middle of the piece, on the stage. */
  offset: Point;
  moving: boolean;
}

const shift = ({ x, y }: Point) => `translate(${x}px, ${y}px)`;

export function Piece({ part, label, pose, paint, plan, at, scale, layer, flat, floats, mark, isLocked, isActive, refusals, isLeftOver, order, reach, env, ...tell }: PieceProps) {
  const { id, piece } = part;
  const form = formOf(piece, pose);
  const { unit } = plan;
  const button = useRef<HTMLButtonElement>(null);
  const spinner = useRef<HTMLSpanElement>(null);
  const hold = useRef<Hold | null>(null);
  /** Where it can be seen right now. */
  const seen = useRef(at);
  const measured = useRef(plan);
  const [isHeld, setHeld] = useState(false);
  /** Every time it was let go, it has to find its way from there. */
  const [landing, setLanding] = useState({ count: 0, refused: false });

  /* ---------- Movements ---------- */

  const glide = useEffectEvent(() => {
    const from = seen.current;
    seen.current = at;
    // When the stage has another size, everything is in its new place at once.
    const isSameStage = measured.current === plan;
    measured.current = plan;
    const [x, y] = [from.x - at.x, from.y - at.y];
    if (!isSameStage || env.reducedMotion || Math.hypot(x, y) < 1) return;
    // What does not fit shakes its head before it goes home.
    const head = landing.refused ? [0, 9, -9, 7, -5, 0].map((by) => ({ transform: shift({ x: from.x + by, y: from.y }) })) : [{ transform: shift(from) }];
    const duration = (landing.refused ? 700 : 200 + Math.min(260, Math.hypot(x, y) * 0.4)) / env.speed;
    button.current!.animate([...head, { transform: shift(at) }].map((frame, i, all) => ({ ...frame, offset: landing.refused ? (i === all.length - 1 ? 1 : i * 0.1) : i, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })), { duration });
  });
  useLayoutEffect(() => glide(), [at.x, at.y, landing]);

  const before = useRef(pose);
  const spin = useEffectEvent(() => {
    const { turn, flip } = before.current;
    before.current = pose;
    const by = wrap(pose.turn - turn);
    if (env.reducedMotion || (by === 0 && flip === pose.flip)) return;
    const from = flip === pose.flip ? `rotate(${(by > 4 ? 8 - by : -by) * 45}deg)` : 'scaleX(-1)';
    spinner.current!.animate([{ transform: from }, { transform: 'none' }], { duration: 260 / env.speed, easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)' });
  });
  useLayoutEffect(() => spin(), [pose.turn, pose.flip]);

  /** Every touch gets an answer. */
  const hop = () => {
    if (!env.reducedMotion) spinner.current!.animate([{ transform: 'none' }, { transform: 'scale(1.1)', offset: 0.35 }, { transform: 'none' }], { duration: 240 / env.speed, easing: 'ease-out' });
  };

  const shakeHead = useEffectEvent(() => {
    if (!env.reducedMotion) spinner.current!.animate([0, 9, -9, 7, -5, 0].map((by) => ({ transform: `translateX(${by}px)` })), { duration: 400 / env.speed });
  });
  useEffect(() => {
    if (refusals > 0) shakeHead();
  }, [refusals]);

  /* ---------- Fingers and the mouse ---------- */

  const down = (event: PointerEvent<HTMLButtonElement>) => {
    if (!isActive || hold.current || event.button !== 0) return;
    button.current!.setPointerCapture(event.pointerId);
    const table = button.current!.offsetParent!.getBoundingClientRect();
    const from = { x: event.clientX, y: event.clientY };
    // The point that was touched stays below the finger when the piece grows.
    const offset = {
      x: (table.left + at.x - from.x) / scale - table.left,
      y: (table.top + at.y - from.y) / scale - table.top - (event.pointerType === 'touch' ? ABOVE_FINGER : 0),
    };
    hold.current = { pointer: event.pointerId, from, offset, moving: false };
  };
  const move = (event: PointerEvent) => {
    const held = hold.current;
    if (!held || held.pointer !== event.pointerId || isLocked) return;
    if (!held.moving) {
      if (Math.hypot(event.clientX - held.from.x, event.clientY - held.from.y) < TREMBLE) return;
      held.moving = true;
      setHeld(true);
      tell.onPick(id);
    }
    seen.current = { x: event.clientX + held.offset.x, y: event.clientY + held.offset.y };
    button.current!.style.transform = shift(seen.current);
    tell.onDrag(id, seen.current);
  };
  const up = (event: PointerEvent, isCancelled = false) => {
    const held = hold.current;
    if (!held || held.pointer !== event.pointerId) return;
    hold.current = null;
    if (!held.moving) {
      if (isCancelled) return;
      hop();
      return tell.onTap(id);
    }
    setHeld(false);
    const fits = tell.onDrop(id, isCancelled ? null : seen.current);
    // The style that React knows. It only writes it when it changes.
    button.current!.style.transform = shift(at);
    setLanding(({ count }) => ({ count: count + 1, refused: !fits }));
  };

  // A menu opens, or the solution is shown: nothing stays at the finger.
  const letGo = useEffectEvent(() => {
    const held = hold.current;
    hold.current = null;
    if (!held?.moving) return;
    setHeld(false);
    tell.onDrop(id, null);
    button.current!.style.transform = shift(at);
    setLanding(({ count }) => ({ count: count + 1, refused: false }));
  });
  useLayoutEffect(() => {
    if (!isActive) letGo();
  }, [isActive]);

  const { left, top, width, height } = form.box;
  return (
    <button
      ref={button}
      type="button"
      className={cx('tg-piece', mark && 'tg-marked')}
      data-piece={id}
      data-on={flat ? 'figure' : 'free'}
      data-held={isHeld || floats || undefined}
      data-mark={mark ?? undefined}
      data-left={isLeftOver || undefined}
      aria-label={label}
      aria-pressed={mark === 'chosen'}
      tabIndex={isActive && !isLocked ? 0 : -1}
      style={
        {
          width: width * unit,
          height: height * unit,
          marginLeft: left * unit,
          marginTop: top * unit,
          transform: shift(at),
          zIndex: isHeld || floats ? 60 : layer,
          '--middle': `${-left * unit}px ${-top * unit}px`,
          '--order': order,
          '--size': isHeld || floats ? 1.04 : scale * (mark && !flat ? 1.12 : 1),
        } as CSSProperties
      }
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={(event) => up(event, true)}
      // Only screen readers and switches click without touching.
      onClick={(event) => event.detail === 0 && isActive && tell.onTap(id)}
      onKeyUp={(event) => event.key === ' ' && event.preventDefault()}
      onKeyDown={(event) => isActive && tell.onKey(id, event)}
      onBlur={() => tell.onBlur(id)}
    >
      <span className="tg-size">
        <span ref={spinner} className="tg-spin">
          <Toy form={form} paint={paint} unit={unit} flat={flat && !isHeld} reach={reach} />
        </span>
      </span>
    </button>
  );
}
