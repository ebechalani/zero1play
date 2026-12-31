/**
 * The rules of moving pieces, without a screen: who holds what, and what happens
 * when a finger lets go. The controller draws whatever this decides.
 *
 * A piece gets into the hand in two ways. A finger drags it, or a tap or a key
 * takes it, and then it stays in hand until the next tap or key gives it a place.
 */
export interface Point {
  x: number;
  y: number;
}

export interface Finger {
  pointerId: number;
  pieceId: string;
  from: Point;
  at: Point;
  /** When it came down, in milliseconds. */
  since: number;
  /** It went far enough: this is a drag and no longer a tap. */
  moving: boolean;
  /** The piece was already in hand, taken with a tap or a key, when the finger came. */
  again: boolean;
}

export interface DragState {
  inHand: string | null;
  finger: Finger | null;
  /** The target that would get the piece now. */
  over: string | null;
}

export type DragAction =
  /** `isTwice`: the second tap of a double tap, which does not put a piece back. */
  | { type: 'press'; pointerId: number; pieceId: string; at: Point; time: number; isTwice?: boolean }
  | { type: 'move'; pointerId: number; at: Point }
  | { type: 'release'; pointerId: number; time: number }
  /** The browser takes the finger away, or the game is paused. */
  | { type: 'cancel'; pointerId?: number }
  /** A tap or a key on a piece. */
  | { type: 'take'; pieceId: string }
  | { type: 'aim'; targetId: string | null }
  /** A tap or a key on a target. */
  | { type: 'place'; targetId: string }
  | { type: 'putBack' }
  /** The piece is no longer part of the game. */
  | { type: 'gone'; pieceId: string };

export interface Step {
  state: DragState;
  /** A piece left the hand: for a target, or for its home when `targetId` is null. */
  released?: { pieceId: string; targetId: string | null };
}

export const AT_REST: DragState = { inHand: null, finger: null, over: null };

/**
 * Small children wobble when they tap, and they press for long. A movement this short
 * still counts as a tap, unless there was time to aim at a target on purpose.
 */
const WOBBLE = { distance: 28, ms: 600, msOverTarget: 260 };

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** `threshold` is how far a finger may move, in pixels, before the piece follows it. */
export function step(state: DragState, action: DragAction, threshold = 8): Step {
  const { inHand, finger, over } = state;
  switch (action.type) {
    case 'press': {
      // One finger plays. All others are ignored until it lets go.
      if (finger) return { state };
      const { pointerId, pieceId, at, time, isTwice = false } = action;
      return { state: { ...state, finger: { pointerId, pieceId, from: at, at, since: time, moving: false, again: inHand === pieceId && !isTwice } } };
    }
    case 'move': {
      if (finger?.pointerId !== action.pointerId) return { state };
      const moving = finger.moving || distance(finger.from, action.at) > threshold;
      const next = { ...state, finger: { ...finger, at: action.at, moving } };
      if (!moving || finger.moving) return { state: next };
      const other = inHand !== null && inHand !== finger.pieceId;
      return {
        state: { ...next, inHand: finger.pieceId, over: null },
        released: other ? { pieceId: inHand, targetId: null } : undefined,
      };
    }
    case 'release': {
      if (finger?.pointerId !== action.pointerId) return { state };
      // A tap. The click that follows decides what it means.
      if (!finger.moving) return { state: { ...state, finger: null } };
      const time = action.time - finger.since;
      const wobble = distance(finger.from, finger.at) < WOBBLE.distance && time < (over === null ? WOBBLE.ms : WOBBLE.msOverTarget);
      if (wobble && !finger.again) return { state: { inHand: finger.pieceId, finger: null, over: null } };
      return { state: AT_REST, released: { pieceId: finger.pieceId, targetId: wobble ? null : over } };
    }
    case 'cancel': {
      if (!finger || (action.pointerId !== undefined && action.pointerId !== finger.pointerId)) return { state };
      if (!finger.moving) return { state: { ...state, finger: null } };
      return { state: AT_REST, released: { pieceId: finger.pieceId, targetId: null } };
    }
    case 'take': {
      if (finger) return { state };
      const back = inHand === null ? undefined : { pieceId: inHand, targetId: null };
      // The same piece again puts it back, another one takes its place in the hand.
      return { state: inHand === action.pieceId ? AT_REST : { ...AT_REST, inHand: action.pieceId }, released: back };
    }
    case 'aim':
      return inHand === null || over === action.targetId ? { state } : { state: { ...state, over: action.targetId } };
    case 'place':
      if (inHand === null || finger) return { state };
      return { state: AT_REST, released: { pieceId: inHand, targetId: action.targetId } };
    case 'putBack':
      return inHand === null ? { state } : { state: AT_REST, released: { pieceId: inHand, targetId: null } };
    case 'gone':
      return inHand === action.pieceId || finger?.pieceId === action.pieceId ? { state: AT_REST } : { state };
  }
}
