// Moves the rings on the screen. React only hears where they end up: every picture in between goes
// straight to the elements. A ring has two halves, one behind the stick and one before it, that move as one.

export interface Pose {
  x: number;
  y: number;
  /** Degrees. */
  turn?: number;
  /** Height and width when it lands: soft toys give way a little. */
  squash?: number;
}
export interface Leg {
  to: Pose;
  /** Milliseconds at normal speed. */
  ms: number;
  ease?: string;
  /** Before the sticks instead of around one. */
  free?: boolean;
  /** Which place it has in its tower, for what lies before what. */
  layer?: number;
  /** When it arrives. */
  arrived?(): void;
}

interface Halves {
  back: HTMLElement;
  front: HTMLElement;
}
interface Ring extends Partial<Halves> {
  pose: Pose;
  /** What is under way. */
  running: Animation[];
  /** Goes up with every new order, so that an old one stops. */
  order: number;
}

const css = ({ x, y, turn = 0, squash = 0 }: Pose) => `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${1 + squash * 0.45}, ${1 - squash})`;

/** Behind the stick, the stick itself in the style sheet, before it, and in the hand. */
const LAYERS = { behind: 1, before: 20, hand: 40 };
/** How quickly a ring comes after the finger, for each picture of the screen. */
const PULL = 0.36;

export type Flights = ReturnType<typeof createFlights>;

export function createFlights() {
  const rings = new Map<number, Ring>();
  let calm = false;
  let isHeld = false;
  let pace = 1;
  let pulled: { ring: number; x: number; y: number } | null = null;
  let frame = 0;

  const of = (id: number): Ring => {
    if (!rings.has(id)) rings.set(id, { pose: { x: 0, y: 0 }, running: [], order: 0 });
    return rings.get(id)!;
  };
  const halves = ({ back, front }: Ring) => [back, front].filter((half) => half !== undefined);
  const setLayer = (ring: Ring, layer: number, free = false) => {
    if (ring.back) ring.back.style.zIndex = `${free ? LAYERS.hand : LAYERS.behind + layer}`;
    if (ring.front) ring.front.style.zIndex = `${free ? LAYERS.hand + 1 : LAYERS.before + layer}`;
  };
  const show = (ring: Ring, pose: Pose) => {
    ring.pose = pose;
    for (const half of halves(ring)) half.style.transform = css(pose);
  };
  /** Where somebody sees the ring at this moment, also in the middle of a flight. */
  const catchIt = (ring: Ring) => {
    if (ring.running.length > 0 && ring.front) {
      const { m41, m42 } = new DOMMatrix(getComputedStyle(ring.front).transform);
      ring.pose = { x: m41, y: m42 };
    }
    for (const animation of ring.running) animation.cancel();
    ring.running = [];
    ring.order++;
  };
  const drop = (id: number) => {
    if (pulled?.ring === id) pulled = null;
  };

  const tick = () => {
    if (!pulled) return;
    const ring = of(pulled.ring);
    const { x, y } = ring.pose;
    const share = calm ? 1 : PULL;
    const next = { x: x + (pulled.x - x) * share, y: y + (pulled.y - y) * share };
    show(ring, { ...next, turn: calm ? 0 : Math.max(-10, Math.min(10, (pulled.x - x) * 0.14)) });
    frame = requestAnimationFrame(tick);
  };

  return {
    /** For the two elements of a ring. */
    hold: (id: number, half: keyof Halves) => (element: HTMLElement | null) => {
      const ring = of(id);
      if (!element) return;
      ring[half] = element;
      element.style.transform = css(ring.pose);
    },
    /** `slower` or faster than usual, and whether anything flies at all. */
    set(isCalm: boolean, factor: number) {
      calm = isCalm;
      pace = factor;
    },
    /** While a menu is open, everything stops in the air. */
    freeze(freezes: boolean) {
      if (freezes === isHeld) return;
      isHeld = freezes;
      for (const { running } of rings.values()) for (const animation of running) animation[freezes ? 'pause' : 'play']();
    },
    put(id: number, pose: Pose, layer: number) {
      const ring = of(id);
      drop(id);
      catchIt(ring);
      show(ring, pose);
      setLayer(ring, layer);
    },
    whereIs: (id: number): Pose => {
      const ring = of(id);
      if (ring.running.length === 0 || !ring.front) return ring.pose;
      const { m41, m42 } = new DOMMatrix(getComputedStyle(ring.front).transform);
      return { x: m41, y: m42 };
    },
    /** One leg after the other. A new order for the same ring wins, from wherever it is. */
    fly(id: number, legs: readonly Leg[]) {
      const ring = of(id);
      drop(id);
      catchIt(ring);
      const { order } = ring;
      const go = (index: number) => {
        const leg = legs[index];
        if (!leg || ring.order !== order) return;
        const from = css(ring.pose);
        show(ring, leg.to);
        if (leg.layer !== undefined || leg.free) setLayer(ring, leg.layer ?? 0, leg.free);
        const arrive = () => {
          if (ring.order !== order) return;
          ring.running = [];
          leg.arrived?.();
          go(index + 1);
        };
        if (calm || leg.ms <= 0 || !ring.front) return arrive();
        ring.running = halves(ring).map((half) => half.animate([{ transform: from }, { transform: css(leg.to) }], { duration: leg.ms * pace, easing: leg.ease ?? 'ease-in-out' }));
        if (isHeld) for (const animation of ring.running) animation.pause();
        ring.running[0].onfinish = arrive;
      };
      go(0);
    },
    /** The ring comes after a finger until it gets another order. */
    pull(id: number, x: number, y: number) {
      if (pulled?.ring !== id) {
        const ring = of(id);
        catchIt(ring);
        setLayer(ring, 0, true);
        cancelAnimationFrame(frame);
        pulled = { ring: id, x, y };
        frame = requestAnimationFrame(tick);
      } else pulled = { ring: id, x, y };
    },
    /** A small movement on the spot, for rings below one that lands. */
    nudge(id: number, squash: number) {
      const ring = of(id);
      if (calm || ring.running.length > 0) return;
      const rest = css(ring.pose);
      for (const half of halves(ring)) half.animate([{ transform: rest }, { transform: css({ ...ring.pose, squash }) }, { transform: rest }], { duration: 190 * pace, easing: 'ease-out' });
    },
    stop() {
      pulled = null;
      cancelAnimationFrame(frame);
      for (const ring of rings.values()) catchIt(ring);
    },
  };
}
