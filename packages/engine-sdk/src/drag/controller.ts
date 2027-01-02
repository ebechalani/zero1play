// Turns fingers, mice and keys into the rules of machine.ts, and draws the result.
// React only hears about what is in hand and over which target. Every frame in between
// goes straight to the elements, so a drag stays smooth on an old school computer.
import { flushSync } from 'react-dom';
import { isKeyClick } from '../shared/press.ts';
import { boxAround, centreOf, clamp, distanceTo, findTarget, isArrow, neighbour, restingPoint, type Box, type Spot } from './geometry.ts';
import { flight, HOME, perform, shake, transformOf, type Leg, type Pose } from './flight.ts';
import { AT_REST, step, type DragAction, type DragState, type Finger, type Point } from './machine.ts';

export interface Drop {
  pieceId: string;
  targetId: string;
  /** The target on the screen, for `api.sparkle`. */
  target: HTMLElement;
}

export interface PieceEntry {
  id: string;
  /** Keeps its place in the layout. */
  home: HTMLElement;
  /** What moves. */
  body: HTMLElement;
  /** Read when needed, so a new label or state counts at once. */
  now(): { label: string; disabled: boolean };
}
export interface TargetEntry {
  id: string;
  element: HTMLElement;
  now(): { label: string; accepts: boolean | ((pieceId: string) => boolean); waitAt?: number };
}

export interface DragOptions {
  /** Input counts. False while the game is paused or shows the answer. */
  active: boolean;
  tapMode: boolean;
  calm: boolean;
  speed: number;
  /** What follows the finger: the piece, or a rope that starts at it. */
  carry: 'piece' | 'rope';
  pick(pieceId: string): void;
  /** Where a tapped piece goes: a target, null for nowhere now, undefined when the child decides. */
  placeFor?(pieceId: string): string | null | undefined;
  /** Return false to refuse. */
  drop(drop: Drop): boolean | void;
  miss(pieceId: string): void;
  sound(name: 'pick' | 'drop'): void;
  tell(what: 'taken' | 'placed' | 'refused' | 'home', piece: string, target?: string): void;
}

/** - `carried`: on a finger  - `held`: taken with a tap or a key  - `refused`: comes back from the wrong place */
export type PieceView = 'idle' | 'carried' | 'held' | 'refused';
/** - `ready`: would take what is in hand  - `over`: gets it when it is let go now */
export type TargetView = 'idle' | 'ready' | 'over';

/** A rope that is being pulled, for whoever draws it. */
export interface Pull {
  from: string;
  /** On the screen. */
  tip: Point;
  /** The tip holds on to this target. */
  over: string | null;
  /** Nobody holds it any more, and it was not tied to anything: it runs back. */
  loose?: boolean;
}

/** What somebody saw of a piece: its middle on the screen, and how big and how tilted it was. */
interface Sight extends Point {
  /** Of its place in the layout, on the screen. */
  width: number;
  angle: number;
  scale: number;
}

interface Carrier {
  piece: PieceEntry;
  /** How the piece is drawn. */
  pose: Pose;
  /** The middle of the piece when the finger came, and its size, on the screen. */
  centre: Point;
  size: { width: number; height: number };
  /** How far the finger went before the piece noticed. The piece catches up smoothly. */
  lag: Point;
  /** Touch hides what is below the finger, so the piece rises above it. */
  rise: number;
  /** From 0 to 1: taken off the table, and held by a target. */
  lift: number;
  pull: number;
  velocity: number;
  last: { x: number; time: number };
  frame: number;
}

const LIFTED_SCALE = 1.08;
/** Degrees. */
const STEEPEST = 9;
/** How strongly a target pulls a piece that is over it. */
const MAGNET = 0.3;
/** Browsers send a click right after a drag. It is not meant as a tap. */
const CLICK_AFTER_DRAG = 80;
const REFUSED_FOR = 1000;
/** Taps beside a target still count for it, up to this distance. */
const TAP_REACH = 44;
/** Small hands often tap twice. Within this time and distance the second tap is not another wish. */
const TWICE = 300;
const SAME_SPOT = 24;
/** What the end of a rope covers. */
const TIP = { width: 40, height: 40 };

const boxOf = (element: Element): Box => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
};

export type DragController = ReturnType<typeof createDragController>;

export function createDragController(options: () => DragOptions) {
  const pieces = new Map<string, PieceEntry>();
  const targets = new Map<string, TargetEntry>();
  const listeners = new Set<() => void>();
  const pullers = new Set<(pull: Pull | null) => void>();
  const flights = new Map<string, Animation>();
  /** Pieces on the way to the place that they were just given to. */
  const arriving = new Set<string>();

  let area: HTMLElement | null = null;
  let state: DragState = AT_REST;
  let carrier: Carrier | null = null;
  let pointerType = 'mouse';
  let takenWith: 'tap' | 'key' = 'tap';
  let dragEnd = -Infinity;
  /** The last tap that was answered. */
  let lastTap = { x: 0, y: 0, time: -Infinity };
  const remember = ({ clientX: x, clientY: y, timeStamp: time }: MouseEvent) => void (lastTap = { x, y, time });
  /** The second tap of a double tap. */
  const isTwice = ({ clientX, clientY, timeStamp }: MouseEvent) => timeStamp - lastTap.time < TWICE && Math.hypot(clientX - lastTap.x, clientY - lastTap.y) < SAME_SPOT;
  let refused: string | null = null;
  let refusal: ReturnType<typeof setTimeout> | undefined;
  /** The piece that a target has just taken: what it looked like when it was let go. */
  let landing: { pieceId: string; targetId: string; sight: Sight } | null = null;

  const changed = () => {
    for (const listener of listeners) listener();
  };
  const accepts = (target: TargetEntry, pieceId: string) => {
    const { accepts } = target.now();
    return target.id !== pieceId && (typeof accepts === 'function' ? accepts(pieceId) : accepts);
  };
  const spots = (pieceId: string): Spot[] =>
    [...targets.values()].flatMap((target) => (accepts(target, pieceId) ? { id: target.id, box: boxOf(target.element) } : []));
  let lastPull: Pull | null = null;
  const pull = (now: Pull | null) => {
    if (options().carry !== 'rope') return;
    lastPull = now?.loose ? null : now;
    for (const puller of pullers) puller(now);
  };
  /** Somebody may show the whole stage smaller or bigger. Movements are measured on the screen and drawn inside. */
  const zoom = () => (area ? area.getBoundingClientRect().width / area.offsetWidth : 0) || 1;

  /* ---------- Pieces in the air ---------- */

  function takeOff({ body, home }: PieceEntry) {
    body.dataset.lifted = '';
    home.dataset.away = '';
  }
  function land({ id, body, home }: PieceEntry) {
    flights.get(id)?.cancel();
    flights.delete(id);
    arriving.delete(id);
    delete body.dataset.lifted;
    delete home.dataset.away;
    body.style.transform = '';
  }

  /** Flies a piece along some legs. It lands where the layout wants it, or stays in the air at `hover`. */
  function send(piece: PieceEntry, legs: Leg[], hover?: Pose) {
    const { calm, speed } = options();
    if (calm && !hover) return land(piece);
    flights.get(piece.id)?.cancel();
    takeOff(piece);
    piece.body.style.transform = hover ? transformOf(hover) : '';
    if (calm) return;
    const animation = perform(piece.body, legs, speed);
    flights.set(piece.id, animation);
    animation.onfinish = () => (hover ? flights.delete(piece.id) : land(piece));
  }

  /** The pose in which the middle of a piece is at this point of the screen. */
  function poseAt({ x, y }: Point, piece: PieceEntry, { angle = 0, scale = 1 } = {}): Pose {
    const home = centreOf(boxOf(piece.home));
    const inside = zoom();
    return { x: (x - home.x) / inside, y: (y - home.y) / inside, angle, scale };
  }

  /** How a piece is drawn right now, also in the middle of a flight. */
  function poseNow(piece: PieceEntry): Pose {
    const body = boxOf(piece.body);
    const { angle, scale } = carrier?.piece === piece ? carrier.pose : { angle: 0, scale: body.width / boxOf(piece.home).width || 1 };
    return poseAt(centreOf(body), piece, { angle, scale });
  }

  /** Pieces pop up when a round begins. A quick child does not wait for that. */
  function finishEntrance({ home }: PieceEntry) {
    for (const animation of area?.getAnimations({ subtree: true }) ?? []) {
      const effect = animation.effect as KeyframeEffect | null;
      if (effect?.target?.contains(home) && effect.getComputedTiming().endTime !== Infinity) animation.finish();
    }
  }

  /* ---------- Following the finger ---------- */

  function startCarrying(piece: PieceEntry, { from, at }: { from: Point; at: Point }) {
    finishEntrance(piece);
    const [pose, centre, { width, height }] = [poseNow(piece), centreOf(boxOf(piece.body)), boxOf(piece.home)];
    flights.get(piece.id)?.cancel();
    flights.delete(piece.id);
    takeOff(piece);
    carrier = {
      piece, pose, centre,
      size: { width, height },
      lag: { x: at.x - from.x, y: at.y - from.y },
      rise: pointerType === 'touch' ? Math.min(40, height * 0.22) : 0,
      lift: 0, pull: 0, velocity: 0,
      last: { x: at.x, time: performance.now() },
      frame: requestAnimationFrame(follow),
    };
  }

  /** Where the middle of the piece belongs while the finger is where it is. */
  const goalOf = ({ centre, rise }: Carrier, { from, at }: Finger): Point => ({ x: centre.x + at.x - from.x, y: centre.y + at.y - from.y - rise });

  /** Finds the target that would get the piece. It counts where the piece is going, not how far it has come. */
  function aimFinger() {
    const { finger, over } = state;
    if (!carrier || !finger) return;
    const box = options().carry === 'rope' ? boxAround(finger.at, TIP) : boxAround(goalOf(carrier, finger), carrier.size);
    apply({ type: 'aim', targetId: findTarget(box, finger.at, spots(carrier.piece.id), over) });
  }

  function follow(time: number) {
    aimFinger();
    if (!carrier || !state.finger) return;
    const { piece, size, lag, rise, last } = carrier;
    const { at } = state.finger;
    const { calm, carry } = options();
    const elapsed = clamp(time - last.time, 1, 64);
    /** Moves a value towards its goal, equally fast on every screen. */
    const ease = (value: number, goal: number, ms: number) => goal + (value - goal) * Math.exp(-elapsed / ms);

    if (carry === 'rope') {
      pull({ from: piece.id, tip: at, over: state.over });
    } else {
      carrier.lift = calm ? 1 : ease(carrier.lift, 1, 55);
      const behind = 1 - carrier.lift;
      const goal = goalOf(carrier, state.finger);
      const middle = { x: goal.x - lag.x * behind, y: goal.y + (rise - lag.y) * behind };
      const over = state.over === null ? undefined : targets.get(state.over);
      carrier.pull = calm ? 0 : ease(carrier.pull, over ? 1 : 0, 70);
      const rest = over ? restingPoint(boxAround(middle, size), boxOf(over.element)) : middle;
      const share = carrier.pull * MAGNET;
      carrier.velocity = ease(carrier.velocity, (at.x - last.x) / elapsed, 60);
      carrier.pose = poseAt({ x: middle.x + (rest.x - middle.x) * share, y: middle.y + (rest.y - middle.y) * share }, piece, {
        angle: calm ? 0 : clamp(carrier.velocity * 11, -STEEPEST, STEEPEST),
        scale: calm ? 1 : 1 + (LIFTED_SCALE - 1) * carrier.lift,
      });
      piece.body.style.transform = transformOf(carrier.pose);
    }
    carrier.last = { x: at.x, time };
    carrier.frame = requestAnimationFrame(follow);
  }

  function stopCarrying() {
    if (carrier) cancelAnimationFrame(carrier.frame);
    carrier = null;
  }

  /* ---------- Rules ---------- */

  function apply(action: DragAction) {
    const before = state;
    // A shaking hand that prefers to tap should not start a drag by accident.
    const threshold = options().tapMode ? 16 : pointerType === 'mouse' ? 4 : 8;
    const next = step(state, action, threshold);
    state = next.state;
    if (state.finger?.moving && !before.finger?.moving) startCarrying(pieces.get(state.finger.pieceId)!, state.finger);
    if (state.inHand !== null && state.inHand !== before.inHand) {
      options().sound('pick');
      options().pick(state.inHand);
    }
    if (next.released) settle(next.released.pieceId, next.released.targetId);
    if (state.inHand !== before.inHand || state.over !== before.over || state.finger?.moving !== before.finger?.moving) changed();
  }

  /** A piece left the hand. */
  function settle(pieceId: string, targetId: string | null) {
    const { drop, miss, sound, tell, carry, speed } = options();
    const piece = pieces.get(pieceId);
    const target = targetId === null ? undefined : targets.get(targetId);
    const byFinger = carrier !== null;
    if (!piece) return stopCarrying();
    const from = carry === 'rope' ? HOME : poseNow(piece);
    stopCarrying();
    if (!target) {
      if (byFinger) miss(pieceId);
      pullBack(piece);
      tell('home', piece.now().label);
      return from.x || from.y ? send(piece, [flight(from, HOME)]) : land(piece);
    }

    const [label, middle, order] = [piece.now().label, centreOf(boxOf(target.element)), pieceOrder()];
    if (carry === 'piece') {
      // Stays where the finger let go until the game has decided.
      flights.get(pieceId)?.cancel();
      piece.body.style.transform = transformOf(from);
      landing = { pieceId, targetId: target.id, sight: { ...sightOf(piece), angle: from.angle, scale: from.scale } };
    }
    let accepted = true;
    flushSync(() => {
      accepted = drop({ pieceId, targetId: target.id, target: target.element }) !== false;
    });
    if (accepted) {
      pull(null);
      sound('drop');
      tell('placed', label, target.now().label);
      // Still here, for example because only a copy was given away.
      const isHere = pieces.get(pieceId) === piece;
      if (isHere) land(piece);
      // Where the place is known, the same piece may be needed again at once.
      if (!byFinger) {
        if (isHere && options().placeFor && !piece.now().disabled) piece.body.focus({ preventScroll: true });
        else focusNext(order, pieceId);
      }
      return;
    }
    landing = null;
    refused = pieceId;
    clearTimeout(refusal);
    refusal = setTimeout(() => {
      refused = null;
      changed();
    }, REFUSED_FOR / speed);
    pullBack(piece);
    tell('refused', label, target.now().label);
    const rest = poseAt(middle, piece);
    send(piece, carry === 'rope' ? [shake(HOME)] : byFinger ? [shake(from), flight({ ...from, angle: 0 }, HOME)] : [flight(from, rest, 1), shake(rest), flight(rest, HOME)]);
    if (!byFinger) piece.body.focus({ preventScroll: true });
  }

  /** The rope was not tied to anything. */
  function pullBack({ id }: PieceEntry) {
    if (lastPull?.from === id) pull({ ...lastPull, over: null, loose: true });
  }

  /** A tap, a key, or the click of a screen reader. */
  /** This and the next two say whether they could do it. */
  function take(id: string, how: 'tap' | 'key') {
    const piece = pieces.get(id);
    if (!piece || piece.now().disabled || !options().active || state.finger) return false;
    takenWith = how;
    // Rendered at once, because one of the places gets the focus.
    flushSync(() => apply({ type: 'take', pieceId: id }));
    askForPlace(piece);
    return true;
  }

  function askForPlace(piece: PieceEntry) {
    const known = options().placeFor?.(piece.id);
    if (known !== undefined) {
      if (known !== null) place(known);
      // Nowhere, or into a place that does not want it.
      if (state.inHand === piece.id) putBack();
      return;
    }
    options().tell('taken', piece.now().label);
    placeButtons()[0]?.focus({ preventScroll: true });
  }

  function putBack() {
    const piece = state.inHand === null ? undefined : pieces.get(state.inHand);
    if (!piece || state.finger) return false;
    apply({ type: 'putBack' });
    piece.body.focus({ preventScroll: true });
    return true;
  }

  function place(targetId: string) {
    const target = targets.get(targetId);
    if (state.inHand === null || !target || !accepts(target, state.inHand) || !options().active) return false;
    apply({ type: 'place', targetId });
    return true;
  }

  /** While something is held, the target with the focus or below the mouse shows what would happen. */
  function aim(targetId: string | null) {
    const piece = state.inHand === null ? undefined : pieces.get(state.inHand);
    if (!piece || state.finger || state.over === targetId) return;
    apply({ type: 'aim', targetId });
    const target = targetId === null ? undefined : targets.get(targetId);
    if (options().carry === 'rope') return pull(target ? { from: piece.id, tip: centreOf(boxOf(target.element)), over: target.id } : null);
    // With keys the piece itself goes there. With taps it waits where the finger can still put it back.
    if (takenWith !== 'key' || !target) return;
    const box = boxOf(target.element);
    const { x, y } = centreOf(box);
    const { waitAt = 0.5 - Math.min(0.18, 28 / box.height) } = target.now();
    const hover = poseAt({ x, y: y + box.height * (waitAt - 0.5) }, piece, { scale: 1.04 });
    send(piece, [flight(poseNow(piece), hover)], hover);
  }

  /* ---------- Hands and keys ---------- */

  const placeButtons = () => [...(area?.querySelectorAll<HTMLElement>('[data-place]') ?? [])];
  const pieceOrder = () => [...(area?.querySelectorAll<HTMLElement>('[data-piece]') ?? [])].map((body) => body.dataset.piece!);
  const pieceAt = (element: Element) => element.closest<HTMLElement>('[data-piece]')?.dataset.piece;
  const placeAt = (element: Element) => element.closest<HTMLElement>('[data-place]')?.dataset.place;

  /** After a piece found its place, the keyboard goes on with the next one. */
  function focusNext(order: string[], placed: string) {
    const start = order.indexOf(placed) + 1;
    const waiting = [...order.slice(start), ...order.slice(0, start)].flatMap((id) => {
      const piece = id === placed ? undefined : pieces.get(id);
      return piece && !piece.now().disabled ? piece : [];
    });
    const next = waiting.find(({ home }) => !home.closest('[data-target]')) ?? waiting[0];
    (next?.body ?? area)?.focus({ preventScroll: true });
  }

  function pointerDown(event: PointerEvent) {
    const id = pieceAt(event.target as Element);
    const piece = id === undefined ? undefined : pieces.get(id);
    if (!piece || piece.now().disabled || !options().active || event.button !== 0 || state.finger) return;
    const { pointerId } = event;
    pointerType = event.pointerType;
    apply({ type: 'press', pointerId, pieceId: piece.id, at: { x: event.clientX, y: event.clientY }, time: event.timeStamp, isTwice: isTwice(event) });

    // The window hears about this finger wherever it goes, even when the piece disappears below it.
    const done = new AbortController();
    const on = (type: 'pointermove' | 'pointerup' | 'pointercancel', react: (event: PointerEvent) => void) =>
      window.addEventListener(type, (event) => event.pointerId === pointerId && react(event), { signal: done.signal });
    const track = (event: PointerEvent) => apply({ type: 'move', pointerId, at: { x: event.clientX, y: event.clientY } });
    const finish = (event: PointerEvent, action: DragAction) => {
      // A menu can take the piece out of the hand while the finger still lies on it. Letting go is no wish then, either.
      if (state.finger?.pointerId !== pointerId || state.finger.moving) dragEnd = event.timeStamp;
      done.abort();
      apply(action);
    };
    on('pointermove', (event) => {
      // The button was released where nobody could see it, for example in another window.
      if (event.pointerType === 'mouse' && event.buttons === 0) return finish(event, { type: 'cancel', pointerId });
      const wasMoving = state.finger?.moving;
      track(event);
      if (state.finger?.moving && !wasMoving) piece.body.setPointerCapture(pointerId);
    });
    on('pointerup', (event) => {
      // A quick throw can be over before a single frame was drawn.
      track(event);
      aimFinger();
      const carried = carrier;
      flushSync(() => finish(event, { type: 'release', pointerId, time: event.timeStamp }));
      if (!carried || carrier !== carried) return;
      // The hand only trembled. This was a tap, so the piece goes back and waits.
      const from = poseNow(piece);
      stopCarrying();
      pullBack(piece);
      if (options().carry === 'piece') send(piece, [flight(from, HOME)]);
      remember(event);
      takenWith = 'tap';
      askForPlace(piece);
    });
    on('pointercancel', (event) => finish(event, { type: 'cancel', pointerId }));
  }

  /** What a tap is meant for. A piece on the way to its new place does not catch it: that is for what lies below. */
  function tapped(event: MouseEvent): Element {
    const { target, clientX, clientY } = event;
    const isArriving = (element: Element) => arriving.has(pieceAt(element) ?? '');
    if (!isArriving(target as Element)) return target as Element;
    return document.elementsFromPoint(clientX, clientY).find((element) => area?.contains(element) && !isArriving(element)) ?? area!;
  }

  function click(event: MouseEvent) {
    // The click of a key has no place, and means what it says.
    if (isKeyClick(event)) return void answer(event, event.target as Element);
    if (event.timeStamp - dragEnd < CLICK_AFTER_DRAG) return;
    const element = tapped(event);
    const pieceId = pieceAt(element);
    const countsAll = pieceId !== undefined && pieces.get(pieceId)?.home.dataset.everyTap !== undefined;
    if (isTwice(event) && !countsAll) return;
    // Whoever taps a little too early taps again at once, and that one counts.
    if (answer(event, element)) remember(event);
  }

  function answer(event: MouseEvent, element: Element): boolean {
    const [targetId, pieceId] = [placeAt(element), pieceAt(element)];
    if (targetId !== undefined) return place(targetId);
    if (pieceId !== undefined) return state.inHand === pieceId ? putBack() : take(pieceId, 'tap');
    if (state.inHand === null || state.finger) return false;
    // Another button among the places, such as one that says a word again.
    if (element.closest('button, a, input, label, select')) return false;
    const point = { x: event.clientX, y: event.clientY };
    const [near] = spots(state.inHand)
      .map(({ id, box }) => ({ id, away: distanceTo(box, point) }))
      .sort((a, b) => a.away - b.away);
    return near !== undefined && near.away < TAP_REACH && place(near.id);
  }

  function keyDown(event: KeyboardEvent) {
    const [targetId, pieceId] = [placeAt(event.target as Element), pieceAt(event.target as Element)];
    const { key, repeat } = event;
    const isPress = key === 'Enter' || key === ' ';
    if (key === 'Escape' ? state.inHand === null : (targetId ?? pieceId) === undefined || !(isPress || isArrow(key))) return;
    // Nobody else should close a menu or scroll the page with it.
    event.preventDefault();
    event.stopPropagation();
    if (key === 'Escape') return void putBack();
    if (isArrow(key)) return walk(event.target as Element, key);
    // A key that is held down must not pick up and place in turns.
    if (repeat) return;
    if (targetId !== undefined) place(targetId);
    else if (state.inHand === pieceId) putBack();
    else take(pieceId!, 'key');
  }

  /** Arrow keys go to the next place while something is held, and to the next piece otherwise. */
  function walk(from: Element, key: Parameters<typeof neighbour>[2]) {
    if (state.inHand !== null) takenWith = 'key';
    const choices = state.inHand === null ? [...pieces.values()].flatMap(({ now, body }) => (now().disabled ? [] : body)) : placeButtons();
    const others = choices.filter((element) => element !== from);
    const next = neighbour(boxOf(from), others.map((element, i) => ({ id: String(i), box: boxOf(element) })), key);
    if (next !== null) others[Number(next)].focus({ preventScroll: true });
  }

  function attach(element: HTMLElement) {
    area = element;
    const gone = new AbortController();
    const { signal } = gone;
    element.addEventListener('pointerdown', pointerDown, { signal });
    element.addEventListener('click', click, { signal });
    element.addEventListener('keydown', keyDown, { signal });
    element.addEventListener('focusin', (event) => takenWith === 'key' && aim(placeAt(event.target as Element) ?? null), { signal });
    element.addEventListener('pointerover', (event) => event.pointerType === 'mouse' && takenWith === 'tap' && aim(placeAt(event.target as Element) ?? null), { signal });
    // A long press asks for a menu, and a picture can be dragged out of the page.
    for (const type of ['contextmenu', 'dragstart'] as const) element.addEventListener(type, (event) => event.preventDefault(), { signal });
    return () => {
      gone.abort();
      stopCarrying();
      state = AT_REST;
      clearTimeout(refusal);
      area = null;
    };
  }

  /* ---------- Gliding to a new place in the layout ---------- */

  /** Where every piece was drawn, just before the page changed. */
  let sights: Map<string, Sight> | null = null;
  let room = '';
  const roomNow = () => (area ? `${area.clientWidth}x${area.clientHeight}` : '');
  const sightOf = ({ home, body }: PieceEntry): Sight => ({ ...centreOf(boxOf(body)), width: boxOf(home).width, angle: 0, scale: 1 });

  function look() {
    if (sights) return;
    sights = new Map();
    room = roomNow();
    for (const piece of pieces.values()) sights.set(piece.id, landing?.pieceId === piece.id ? landing.sight : sightOf(piece));
  }

  /** Every piece glides from where it was to where it is now. */
  function glide() {
    const [seen, landed] = [sights, landing];
    sights = landing = null;
    const held = state.inHand ?? state.finger?.pieceId;
    if (held !== undefined && !pieces.has(held)) apply({ type: 'gone', pieceId: held });
    // In a stage of another size everything is somewhere else, but nothing has moved.
    if (!seen || room !== roomNow()) return;
    const sightBefore = ({ id, home }: PieceEntry) => {
      // Of a piece with copies the original never left the tray. What is new in a target is the copy.
      if (id === landed?.pieceId && home.dataset.copy !== undefined) return undefined;
      return seen.get(id) ?? (home.closest('[data-target]') ? landed?.sight : undefined);
    };
    // First measure everything, then change it, so that the page is laid out only once.
    const legs = [...pieces.values()].flatMap((piece) => {
      const before = sightBefore(piece);
      const { width } = boxOf(piece.home);
      if (!before || width === 0 || (piece.id === held && piece.body.style.transform !== '')) return [];
      const now = centreOf(boxOf(piece.body));
      if (Math.hypot(before.x - now.x, before.y - now.y) < 1 && Math.abs(before.width - width) < 1) return [];
      if (before === landed?.sight) arriving.add(piece.id);
      return { piece, from: poseAt(before, piece, { angle: before.angle, scale: (before.scale * before.width) / width }) };
    });
    for (const { piece, from } of legs) send(piece, [flight(from, HOME, 0.5)]);
  }

  return {
    attach, look, glide,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Hears about every movement of a rope that is being pulled. */
    onPull(puller: (pull: Pull | null) => void) {
      pullers.add(puller);
      return () => void pullers.delete(puller);
    },
    addPiece(piece: PieceEntry) {
      pieces.set(piece.id, piece);
      return () => {
        land(piece);
        // It may already be back at another place.
        if (pieces.get(piece.id) === piece) pieces.delete(piece.id);
        if (carrier?.piece === piece) stopCarrying();
      };
    },
    addTarget(target: TargetEntry) {
      targets.set(target.id, target);
      return () => {
        if (targets.get(target.id) === target) targets.delete(target.id);
      };
    },
    pieceView(id: string): PieceView {
      if (state.inHand === id) return state.finger ? 'carried' : 'held';
      return refused === id ? 'refused' : 'idle';
    },
    targetView(id: string): TargetView {
      const target = targets.get(id);
      if (state.inHand === null || !target || !accepts(target, state.inHand)) return 'idle';
      return state.over === id ? 'over' : 'ready';
    },
    /** Something was taken with a tap or a key and waits for a place. */
    isAsking: () => state.inHand !== null && !state.finger,
    /** What is in hand goes home, for example because the game is paused. */
    cancel() {
      apply({ type: 'cancel' });
      apply({ type: 'putBack' });
    },
  };
}
