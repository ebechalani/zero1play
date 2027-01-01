// The ball that a child pushes along a sign: with a finger, a mouse, or by holding a key. While it
// moves, nothing is rendered again: only a few numbers on the drawing change.
import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { STEP, useGameLoop, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { canGrab, follow, grab, hasArrived, hasLost, type Hold } from './follow.ts';
import { leftOf, shownOf } from './parts.tsx';
import { placeAt } from './spot.ts';
import { solutionOf } from './solution.ts';
import { directionAt, distance, isDot, pointAt, type Point, type Track } from './track.ts';

/** Units a second: with a key, when the game writes, and the hand that shows the way. */
const PACE = { key: 62, pilot: 120, hand: 78 };
/** Seconds: between two strokes, until the hand comes, and until it comes again. */
const REST = 0.3;
const PATIENCE = { first: 0.6, again: 1.5 };
/** The second hint writes this share of the last stroke. The end belongs to the child. */
const LEAD = 0.55;
/** Seconds that the hand stays at a dot. */
const TAP = 1.1;
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
const KEYS = ['Enter', ' ', 'ArrowRight', 'ArrowLeft', 'ArrowDown'];

export interface BallOptions {
  tracks: readonly Track[];
  tolerance: number;
  /** How close a finger has to come to take hold of the ball. */
  reach: number;
  /** Where something is on the stage, in the units of the sign. */
  toUnits(event: PointerEvent): Point;
  env: StageEnv;
  api: StageApi;
  /** A hand shows the way until somebody begins. */
  isShown: boolean;
  /** So often a finger may slip off a stroke before that counts. */
  patience: number;
  /** Hears of every stroke. `isOwn` is false when the game wrote it. */
  onStroke(stroke: number, isOwn: boolean): void;
  onSlip(stroke: number): void;
  /** Somebody asked for help. */
  onHint(isDot: boolean): void;
}

export function useBall({ tracks, tolerance, reach, toUnits, env, api, isShown, patience, onStroke, onSlip, onHint }: BallOptions) {
  const { paused, held, reveal, reducedMotion: isCalm, speed, hint } = env;
  const drawing = useRef<SVGSVGElement>(null);
  const ball = useRef<HTMLDivElement & SVGGElement>(null);
  const hand = useRef<SVGGElement>(null);
  const [stroke, setStroke] = useState(0);
  const isDone = stroke >= tracks.length;
  const world = useRef({
    stroke: 0,
    at: 0,
    hold: null as Hold | null,
    pointer: null as number | null,
    finger: null as Point | null,
    /** The finger has lost the ball and has to come down once more. */
    isBarred: false,
    /** The finger came down while the game was writing. */
    isWaiting: false,
    hasKey: false,
    pilot: false,
    /** So far the game writes. */
    until: 0,
    rest: 0,
    slips: 0,
    note: -1,
    idle: -PATIENCE.first,
    /** The ball as it is seen. Between two strokes it glides. */
    seen: tracks[0].points[0],
  });

  const canPlay = !paused && !reveal && !isDone;
  // Whoever opens a menu with a finger on the ball has let go of it. Otherwise it would leap to the finger afterwards.
  useEffect(() => {
    if (canPlay) return;
    Object.assign(world.current, { pointer: null, hold: null, finger: null, hasKey: false });
    ball.current?.setAttribute('data-footing', 'on');
  }, [canPlay]);

  /** The solution follows the clock, because the player goes on after a while, also on a slow computer. */
  const solution = useRef({ plan: null as ReturnType<typeof solutionOf> | null, seen: 0, since: 0 });
  useEffect(() => {
    solution.current.since = performance.now();
  }, [reveal, held]);
  const showSolution = () => {
    const w = world.current;
    const s = solution.current;
    const now = performance.now();
    s.seen += now - s.since;
    s.since = now;
    s.plan ??= solutionOf(tracks, w.stroke, w.at, PACE.pilot * speed, isCalm);
    const { stroke, at } = s.plan(s.seen);
    while (w.stroke < stroke) arrive(false);
    if (w.stroke >= tracks.length || at <= w.at) return;
    w.at = at;
    sing();
  };

  const arrive = (isOwn: boolean) => {
    const w = world.current;
    drawing.current?.style.setProperty(leftOf(w.stroke), '0');
    drawing.current?.style.setProperty(shownOf(w.stroke), '1');
    const finished = w.stroke;
    Object.assign(w, { stroke: finished + 1, at: 0, hold: null, pilot: false, rest: REST, slips: 0, note: -1, idle: -PATIENCE.first });
    setStroke(finished + 1);
    onStroke(finished, isOwn);
  };

  /** Every sign has its own little tune, which rises with each stroke. */
  const sing = () => {
    const w = world.current;
    const track = tracks[w.stroke];
    const note = Math.floor((w.at / track.points.length) * Math.max(3, Math.min(8, track.length / 16)));
    if (note <= w.note) return;
    w.note = note;
    api.note(SCALE[Math.min(SCALE.length - 1, note + (w.stroke % 4))], { instrument: 'marimba', seconds: 0.25, volume: 0.4 });
  };

  const wobble = (isBig = false) => {
    if (isCalm) return;
    const by = isBig ? 0.16 : 0.09;
    ball.current?.querySelector('.tr-ball-body')?.animate(
      [{ transform: 'none' }, { transform: `rotate(-14deg) scale(${1 + by})` }, { transform: `rotate(12deg) scale(${1 + by})` }, { transform: 'none' }],
      { duration: 420 / speed, easing: 'ease-in-out' },
    );
  };

  /* ---------- Finger and mouse ---------- */

  const press = (event: PointerEvent<HTMLElement>) => {
    const w = world.current;
    if (!canPlay || w.pointer !== null || event.button > 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const finger = toUnits(event);
    const track = tracks[w.stroke];
    // While the game writes, a finger may wait on the line. It takes the ball as soon as its turn has come.
    Object.assign(w, { pointer: event.pointerId, finger, isBarred: false, isWaiting: w.pilot, idle: -PATIENCE.again });
    if (w.pilot) return;
    const isClose = distance(pointAt(track, w.at), finger) <= reach || canGrab(track, w.at, finger, tolerance);
    if (!isClose) {
      // Nothing is dead: the ball calls "here I am".
      api.sfx('tap');
      wobble(true);
      return;
    }
    if (isDot(track)) return arrive(true);
    w.hold = grab(w.at);
    api.sfx('pick');
  };
  const move = (event: PointerEvent) => {
    const w = world.current;
    const track = tracks[w.stroke];
    if (event.pointerId !== w.pointer || !w.finger || !track || !canPlay) return;
    const [from, finger] = [w.finger, toUnits(event)];
    w.finger = finger;
    w.idle = -PATIENCE.again;
    if (isDot(track) || w.isBarred || w.pilot) return;
    if (!w.hold) {
      if (canGrab(track, w.at, finger, tolerance * 0.7)) w.hold = grab(w.at);
      return;
    }
    const was = w.hold.footing;
    w.hold = follow(track, w.hold, from, finger, tolerance);
    w.at = w.hold.at;
    sing();
    const { footing } = w.hold;
    if (footing !== was) ball.current?.setAttribute('data-footing', footing);
    if (footing === 'off' && was !== 'off') {
      if (++w.slips === patience) onSlip(w.stroke);
      else api.sfx('bump');
    }
    if (hasArrived(track, w.at, tolerance)) arrive(true);
    else if (hasLost(w.hold, tolerance)) {
      Object.assign(w, { hold: null, isBarred: true });
      api.sfx('bump');
      wobble(true);
    }
  };
  const release = (event: PointerEvent) => {
    const w = world.current;
    if (event.pointerId !== w.pointer) return;
    Object.assign(w, { pointer: null, hold: null, finger: null });
    ball.current?.setAttribute('data-footing', 'on');
  };

  /* ---------- Keys ---------- */

  const keyDown = (event: KeyboardEvent) => {
    if (!KEYS.includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    world.current.hasKey = canPlay;
  };
  const keyUp = () => {
    world.current.hasKey = false;
  };

  /* ---------- Help ---------- */

  const help = useEffectEvent(() => {
    const w = world.current;
    const track = tracks[w.stroke];
    if (!track || paused) return;
    w.idle = 0;
    const isLast = w.stroke === tracks.length - 1;
    onHint(isDot(track) && (hint < 2 || isLast));
    if (hint < 2 || (isLast && isDot(track))) return;
    // The second hint writes the next stroke, and of the last one only the beginning.
    const last = track.points.length - 1;
    Object.assign(w, { pilot: true, hold: null, rest: 0, until: isLast ? w.at + (last - w.at) * LEAD : last });
  });
  useEffect(() => {
    if (hint > 0) help();
  }, [hint]);

  /* ---------- Time ---------- */

  const step = () => {
    const w = world.current;
    const track = tracks[w.stroke];
    if (!track || reveal) return;
    if (w.rest > 0) {
      w.rest -= STEP;
      return;
    }
    if (w.pilot || w.hasKey) {
      w.idle = -PATIENCE.again;
      const last = track.points.length - 1;
      const end = w.pilot ? w.until : last;
      w.at = isCalm && w.pilot ? end : Math.min(end, w.at + ((w.pilot ? PACE.pilot : PACE.key) * STEP) / (track.step || 1));
      sing();
      if (w.at >= last) arrive(!w.pilot);
      else if (w.pilot && w.at >= end) Object.assign(w, { pilot: false, idle: 0 });
      return;
    }
    if (w.pointer === null) w.idle += STEP;
    // A dot is a tap, and the finger that has waited for it is there already.
    else if (w.isWaiting && w.finger && isDot(track) && distance(track.points[0], w.finger) <= reach) {
      w.isWaiting = false;
      arrive(true);
    }
  };

  const draw = () => {
    if (reveal) showSolution();
    const w = world.current;
    const track = tracks[w.stroke];
    if (!track || !drawing.current || !ball.current) return;
    const place = pointAt(track, w.at);
    const isMoving = w.at > 0 || w.hold;
    w.seen = isMoving || isCalm || distance(w.seen, place) < 0.3 ? place : { x: w.seen.x + (place.x - w.seen.x) * 0.22, y: w.seen.y + (place.y - w.seen.y) * 0.22 };
    placeAt(ball.current, w.seen);
    // Whoever walks looks ahead, and waddles a little.
    const turn = isDot(track) ? 0 : directionAt(track, w.at);
    const ahead = Math.cos((turn * Math.PI) / 180);
    ball.current.style.setProperty('--turn', turn.toFixed(1));
    if (Math.abs(ahead) > 0.3) ball.current.style.setProperty('--face', String(Math.sign(ahead)));
    ball.current.toggleAttribute('data-busy', Boolean(w.hold) || w.hasKey || w.pilot);
    if (!isCalm) ball.current.style.setProperty('--sway', String(Math.sin(w.at * track.step * 0.42)));
    if (w.at > 0) {
      drawing.current.style.setProperty(leftOf(w.stroke), String(track.length - w.at * track.step));
      drawing.current.style.setProperty(shownOf(w.stroke), '1');
    }
    if (!hand.current) return;
    const time = isDot(track) ? TAP : ((track.points.length - 1 - w.at) * track.step) / PACE.hand;
    if (w.idle > time + 0.4) w.idle = -PATIENCE.again;
    const isSeen = isShown && !isCalm && canPlay && w.idle >= 0;
    hand.current.style.opacity = isSeen ? String(Math.min(1, w.idle * 5, Math.max(0, (time + 0.4 - w.idle) * 4))) : '0';
    if (!isSeen) return;
    const to = pointAt(track, w.at + (Math.min(time, w.idle) * PACE.hand) / (track.step || 1));
    placeAt(hand.current, isDot(track) ? { x: to.x, y: to.y - Math.abs(Math.sin(w.idle * 5.7)) * 8 } : to);
  };
  useGameLoop({ runs: !isDone && !held && (!paused || reveal), speed, step, draw });

  return { stroke, isDone, drawing, ball, hand, on: { onPointerDown: press, onPointerMove: move, onPointerUp: release, onPointerCancel: release, onLostPointerCapture: release, onKeyDown: keyDown, onKeyUp: keyUp, onBlur: keyUp } };
}
