import { useEffect, useEffectEvent, useRef, type PointerEvent, type RefObject } from 'react';
import { RIM, type StagePlan } from './layout.ts';
import { stepFrom, type Heading, type Maze, type Order, type Point } from './maze.ts';
import { follow, headingOf, runAlong, traceOn, walkTo } from './steer.ts';
import type { useWalker } from './useWalker.ts';
import { isGateOpen, isMoving, leadOf, spotOf, turnBack } from './walk.ts';

/** Whoever puts the finger so near to the friend, in places, takes it by the hand. */
const NEAR = 1;
/** Pixels that a finger has to move before it is a swipe, and before a tap is no tap any more. */
const SWIPE = 24;
/** The friend presses against a wall when the finger is so far away, in places. */
const PRESSED = 0.85;
/** Arrow keys that may be pressed ahead of the friend. */
const AHEAD = 5;

const KEYS: Record<string, Heading> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };
const KEY_ORDERS: Record<string, Order> = { ArrowUp: 'forward', ArrowRight: 'right', ArrowLeft: 'left' };

interface LeadOptions {
  board: RefObject<HTMLElement | null>;
  plan: StagePlan;
  maze: Maze;
  walker: ReturnType<typeof useWalker>;
  /** It listens to orders and not to a finger. */
  isSteered: boolean;
  isActive: boolean;
  onTouch(): void;
  /** Somebody tapped on the friend. */
  onHop(): void;
  onBump(heading: Heading): void;
  /** The place is too far away. */
  onLost(): void;
  onOrder(order: Order, isHeld: boolean): void;
}

/** Leads the friend with a finger, taps, swipes and the arrow keys. */
export function useLead({ board, plan, maze, walker, isSteered, isActive, onTouch, onHop, onBump, onLost, onOrder }: LeadOptions) {
  const { view, place: size } = plan;
  const touch = useRef<{ id: number; x: number; y: number; holds: boolean; hasMoved: boolean; swiped: Heading | null; wall: string } | null>(null);

  const pointOf = ({ clientX, clientY }: PointerEvent): Point => {
    const box = board.current!.getBoundingClientRect();
    // The stage may be shown smaller or bigger than it is.
    const zoom = box.width / plan.board.width;
    return view.touch({ x: (clientX - box.left) / zoom / size - RIM.side, y: (clientY - box.top) / zoom / size - RIM.top });
  };
  /** From the friend to the finger, in places. */
  const pullOf = (finger: Point) => {
    const { x, y } = spotOf(maze, walker.walk.current);
    return { dx: finger.x - x - 0.5, dy: finger.y - y - 0.5 };
  };
  const pull = (finger: Point) => {
    const { walk } = walker;
    const open = isGateOpen(maze, walk.current);
    const { to, place } = walk.current;
    walk.current.trail = traceOn(maze, leadOf(maze, walk.current, finger));
    const lead = leadOf(maze, walk.current, finger);
    // The finger went back: so does the friend, without walking to the end first. Only what lies there it takes along.
    if (to !== null && !lead.missing.includes(to) && follow(maze, to, lead)[0] === place) turnBack(maze, walk.current);
    walker.pull(finger);
    if (isMoving(walk.current) || follow(maze, place, lead).length > 0) return;
    const { dx, dy } = pullOf(finger);
    const heading = headingOf(dx, dy, PRESSED);
    // Once for every wall.
    const wall = `${place} ${heading}`;
    if (heading === null || stepFrom(maze, place, heading, open) !== null || touch.current?.wall === wall) return;
    if (touch.current) touch.current.wall = wall;
    onBump(heading);
  };
  const go = (way: number[]) => walker.lead((walk) => Object.assign(walk, { way, orders: [], finger: null, trail: [] }));

  const release = (event: PointerEvent, isTap: boolean) => {
    const now = touch.current;
    if (!now || now.id !== event.pointerId) return;
    touch.current = null;
    const finger = pointOf(event);
    const lead = leadOf(maze, walker.walk.current, finger);
    const { place } = walker.standing();
    if (now.holds) {
      walker.pull(null);
      // A quick finger is gone before the friend has come after it.
      if (isActive && isTap) go(follow(maze, place, lead));
    }
    if (!isActive || !isTap || now.hasMoved || now.swiped !== null) return;
    const [x, y] = [Math.floor(finger.x), Math.floor(finger.y)];
    const target = x < 0 || y < 0 || x >= maze.cols || y >= maze.rows ? null : y * maze.cols + x;
    if (target === place) return walker.isMoving() ? undefined : onHop();
    if (now.holds || target === null) return;
    const way = walkTo(maze, place, target, lead.isGateOpen);
    if (way.length > 0) return go(way);
    const { dx, dy } = pullOf(finger);
    onBump(headingOf(dx, dy, 0)!);
    onLost();
  };

  const press = useEffectEvent((event: KeyboardEvent) => {
    if (!(event.key in KEYS) || event.ctrlKey || event.altKey || event.metaKey || !isActive) return;
    // Arrow keys belong to whoever writes or moves a slider.
    if ((event.target as Element | null)?.closest?.('input, textarea, select, [role="slider"], [role="dialog"], [contenteditable]')) return;
    event.preventDefault();
    if (isSteered) {
      const order = KEY_ORDERS[event.key];
      if (!order) return onHop();
      if (!event.repeat || order === 'forward') onOrder(order, event.repeat);
      return;
    }
    const { way } = walker.walk.current;
    if (event.repeat && way.length > 0) return;
    onTouch();
    const heading = view.headingFrom(KEYS[event.key]);
    const { place, taken } = walker.standing();
    const step = (from: number) => stepFrom(maze, from, heading, taken.size === maze.items.length);
    // Quick fingers press the next key while the friend is still on the way.
    const last = way.length > 0 && way.length < AHEAD ? step(way.at(-1)!) : null;
    if (last !== null) return go([...way, last]);
    const next = step(place);
    if (next !== null) go([next]);
    else if (!event.repeat && !walker.isMoving()) onBump(heading);
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => press(event);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);

  return {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      if (!isActive || touch.current || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      // In this game the buttons lead. The friend answers all the same.
      if (isSteered) return onHop();
      const finger = pointOf(event);
      const { dx, dy } = pullOf(finger);
      const holds = Math.hypot(dx, dy) <= NEAR;
      touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY, holds, hasMoved: false, swiped: null, wall: '' };
      onTouch();
      if (!holds) return;
      walker.walk.current.trail = [walker.standing().place];
      pull(finger);
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      const now = touch.current;
      if (!now || now.id !== event.pointerId || !isActive) return;
      const [dx, dy] = [event.clientX - now.x, event.clientY - now.y];
      if (Math.hypot(dx, dy) > SWIPE / 2) now.hasMoved = true;
      if (now.holds) return pull(pointOf(event));
      const shown = headingOf(dx, dy, SWIPE);
      if (shown === null) return;
      [now.x, now.y] = [event.clientX, event.clientY];
      if (shown === now.swiped) return;
      now.swiped = shown;
      const heading = view.headingFrom(shown);
      const { place, taken } = walker.standing();
      const way = runAlong(maze, place, heading, taken.size === maze.items.length);
      if (way.length > 0) go(way);
      else if (!walker.isMoving()) onBump(heading);
    },
    onPointerUp: (event: PointerEvent<HTMLDivElement>) => release(event, true),
    onPointerCancel: (event: PointerEvent<HTMLDivElement>) => release(event, false),
  };
}
