// Keeps ropes tied to things that move. React decides which ropes exist, and this
// draws them: a rope in a hand changes with every frame.
import type { Pull } from '../drag/controller.ts';
import { centreOf, clamp, type Box } from '../drag/geometry.ts';
import type { Point } from '../drag/machine.ts';
import { isReduced } from '../shared/motion.ts';
import { knotOn, ropePath, type Knot } from './rope.ts';

/** Things around a rope may still pop up or make room when something changed. */
const SETTLING = 700;

export function createRopes(svg: SVGSVGElement) {
  const host = svg.parentElement!;
  const loose = svg.querySelector<SVGGElement>('[data-loose]')!;
  /** When a rope was drawn for the first time. */
  const tied = new WeakMap<Element, number>();
  let hand: Pull | null = null;
  /** Where the free end is drawn. It follows the hand softly, and snaps to a target. */
  let tip: Point | null = null;
  let last = 0;
  let until = 0;
  let frame = 0;

  /** From the screen to the coordinates of the layer. Somebody may show everything smaller or bigger. */
  function lens() {
    const layer = svg.getBoundingClientRect();
    const zoom = layer.width / svg.clientWidth || 1;
    const point = ({ x, y }: Point): Point => ({ x: (x - layer.x) / zoom, y: (y - layer.y) / zoom });
    const box = (element: Element): Box => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { ...point({ x, y }), width: width / zoom, height: height / zoom };
    };
    return { point, box };
  }

  function step(now: number) {
    const { point, box } = lens();
    const elapsed = clamp(now - last, 0, 64);
    last = now;
    const find = (id: string) => host.querySelector(`[data-anchor="${CSS.escape(id)}"]`);
    /** At its socket when a thing has one, otherwise on the side that faces the other end. */
    const knot = (thing: Element, towards: Point): Knot => {
      const socket = thing.querySelector('[data-socket]');
      if (!socket) return knotOn(box(thing), towards);
      const at = centreOf(box(socket));
      return { ...knotOn(box(thing), at), ...at };
    };

    for (const rope of svg.querySelectorAll<SVGGElement>('[data-from]')) {
      const [a, b] = [find(rope.dataset.from!), find(rope.dataset.to!)];
      rope.toggleAttribute('data-shown', a !== null && b !== null);
      if (!a || !b) continue;
      if (!tied.has(rope)) {
        tied.set(rope, now);
        // A rope that a child pulled here is already there. Any other one is drawn before the eyes of the reader.
        const wasPulled = hand !== null && [rope.dataset.from, rope.dataset.to].every((id) => id === hand!.from || id === hand!.over);
        rope.toggleAttribute('data-draws', !wasPulled);
      }
      const age = now - tied.get(rope)!;
      const swing = isReduced() ? 0 : 1.4 * Math.exp(-age / 170) * Math.cos(age / 50);
      draw(rope, knot(a, centreOf(box(b))), knot(b, centreOf(box(a))), 1 + swing);
    }

    const start = hand && find(hand.from);
    if (hand && start) {
      const over = hand.over === null ? null : find(hand.over);
      const free = point(hand.tip);
      const from = knot(start, over ? centreOf(box(over)) : (tip ?? free));
      const to = over ? knot(over, from) : { ...free, dx: 0, dy: 0 };
      const goal = hand.loose ? from : to;
      tip ??= { x: from.x, y: from.y };
      const share = isReduced() ? 1 : 1 - Math.exp(-elapsed / (hand.loose || over ? 45 : 16));
      tip = { x: tip.x + (goal.x - tip.x) * share, y: tip.y + (goal.y - tip.y) * share };
      draw(loose, from, { ...to, ...tip }, 1);
      if (hand.loose && Math.hypot(goal.x - tip.x, goal.y - tip.y) < 6) hand = null;
    }
    if (!hand) tip = null;
    loose.toggleAttribute('data-shown', hand !== null);

    cancelAnimationFrame(frame);
    if (hand || now < until) frame = requestAnimationFrame(step);
  }

  /** Something changed: looks again, and keeps looking for a moment. */
  function follow() {
    const now = performance.now();
    until = now + SETTLING;
    step(now);
  }
  const observer = new ResizeObserver(follow);
  observer.observe(host);

  return {
    follow,
    /** What a hand does with a rope. */
    pull(now: Pull | null) {
      if (!hand && now) last = performance.now();
      if (hand?.from !== now?.from) tip = null;
      hand = now;
      follow();
    },
    stop() {
      observer.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}

function draw(rope: SVGGElement, from: Knot, to: Knot, sag: number) {
  const path = ropePath(from, to, sag);
  for (const line of rope.querySelectorAll('path')) line.setAttribute('d', path);
  rope.querySelectorAll('circle').forEach((plug, i) => {
    const { x, y } = [from, to][i];
    plug.setAttribute('cx', x.toFixed(1));
    plug.setAttribute('cy', y.toFixed(1));
  });
}
