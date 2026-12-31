// The game itself: which ring is where, what is in hand, and what follows from it.
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { createFlights } from './flights.ts';
import type { Plan, RingShape } from './layout.ts';
import type { TowerRound } from './plan.ts';
import { down, over, restAt, slip, up } from './routes.ts';
import { allows, finishedOn, flagOn, move, rightOn, solve, type Move, type Sticks } from './rules.ts';
import { RING_NAMES, S } from './strings.ts';

/** A scale: low for the biggest ring, or for the lowest place. */
const SCALE = [60, 62, 64, 65, 67, 69, 71, 72];
const GIGGLE = [79, 83, 79, 84];

export interface TowerOptions {
  round: TowerRound;
  plan: Plan | null;
  shapes: ReadonlyMap<number, RingShape>;
  env: StageEnv;
  api: StageApi;
  onSolved(moves: number): void;
}

export function useTower({ round, plan, shapes, env, api, onSolved }: TowerOptions) {
  const { t, n } = useLocale();
  const { goal, home, flag } = round;
  const puzzle = useMemo(() => ({ goal, home }), [goal, home]);
  const isMoving = home !== null;
  const [history, setHistory] = useState<Sticks[]>([round.sticks]);
  /** The stick from which a ring is in hand, and the one it floats over. */
  const [held, setHeld] = useState<number | null>(null);
  const [above, setAbove] = useState<number | null>(null);
  const [isTouched, setTouched] = useState(false);
  const [giggling, setGiggling] = useState<number | null>(null);
  /** So many hints are answered, or were forgotten because something moved. */
  const [answered, setAnswered] = useState(0);
  /** Rings that are glad: the one that has just come to its place, or all of them at the end. */
  const [glad, setGlad] = useState<{ rings: readonly number[]; count: number }>({ rings: [], count: 0 });
  const [flights] = useState(createFlights);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const sticks = history.at(-1)!;
  const finished = finishedOn(puzzle, sticks);
  const isDone = finished >= 0;
  const isLocked = env.paused || env.reveal || isDone || !plan;
  const wish = flag === null ? -1 : flagOn(puzzle, sticks, flag);
  const topOf = (pole: number) => sticks[pole].at(-1);
  const nameOf = useCallback(
    (ring: number) => (isMoving ? t(S.sized, { ring: t(RING_NAMES[ring]), n: n(goal.length - goal.indexOf(ring)) }) : t(RING_NAMES[ring])),
    [isMoving, goal, t, n],
  );

  const later = useCallback(
    (what: () => void, ms: number) => {
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        what();
      }, ms / env.speed);
      timers.current.add(timer);
    },
    [env.speed],
  );
  useEffect(() => {
    const running = timers.current;
    return () => {
      for (const timer of running) clearTimeout(timer);
      flights.stop();
    };
  }, [flights]);
  useLayoutEffect(() => flights.set(env.reducedMotion, 1 / env.speed), [flights, env.reducedMotion, env.speed]);

  /** After a change of the window everything stands at its new place at once. */
  const settle = useEffectEvent(() => {
    if (!plan) return;
    sticks.forEach((rings, pole) => rings.forEach((ring, place) => flights.put(ring, restAt(plan, pole, place), place)));
    const ring = held === null ? undefined : topOf(held);
    if (ring !== undefined) flights.put(ring, { x: plan.xs[above ?? held!], y: plan.hover }, sticks[held!].length - 1);
  });
  useLayoutEffect(() => settle(), [plan]);

  /* ---------- Flights ---------- */

  const land = (ring: number, pole: number, place: number, now: Sticks) => {
    api.sfx('drop');
    api.note(SCALE[isMoving ? goal.indexOf(ring) : place], { instrument: 'marimba', seconds: 0.5 });
    for (const [i, below] of now[pole].slice(0, place).entries()) flights.nudge(below, 0.1 * ((i + 1) / place));
    const right = rightOn(puzzle, now[pole]);
    if (right === now[pole].length && (!isMoving || pole === flagOn(puzzle, now, flag ?? 0)) && !(isMoving && right < 1)) setGlad(({ count }) => ({ rings: [ring], count: count + 1 }));
  };
  const travel = (ring: number, pole: number, place: number, now: Sticks, after?: () => void) => {
    if (!plan) return;
    const landed = () => {
      land(ring, pole, place, now);
      after?.();
    };
    flights.fly(ring, [...over(plan, flights.whereIs(ring), pole), ...down(plan, pole, place, landed)]);
  };

  const perform = (by: Move) => {
    const now = move(sticks, by);
    const ring = topOf(by.from)!;
    setHistory((before) => [...before, now]);
    setHeld(null);
    setAbove(null);
    setAnswered(env.hint);
    const isEnd = finishedOn(puzzle, now) >= 0;
    travel(ring, by.to, now[by.to].length - 1, now, isEnd ? () => cheer(now, by.to) : undefined);
    return isEnd;
  };

  /** The scale of a tower, from the bottom to the top. */
  const sing = (count: number) => {
    for (const [i, pitch] of SCALE.slice(0, count).entries()) later(() => api.note(pitch, { instrument: 'marimba' }), i * 90);
  };
  /** The whole tower hops, one ring after the other, and sings its scale. */
  const cheer = (now: Sticks, pole: number) => {
    later(() => {
      setGlad(({ count }) => ({ rings: now[pole], count: count + 1 }));
      sing(now[pole].length);
    }, 330);
  };

  /* ---------- What a child can do ---------- */

  const pick = (pole: number) => {
    const ring = topOf(pole);
    if (isLocked || ring === undefined) return false;
    setTouched(true);
    setHeld(pole);
    setAbove(pole);
    api.sfx('pick');
    api.announce(t(S.taken, { ring: nameOf(ring) }));
    flights.fly(ring, up(plan, flights.whereIs(ring), pole, sticks[pole].length - 1));
    return true;
  };
  const putBack = () => {
    if (held === null || !plan) return;
    const [pole, ring] = [held, topOf(held)!];
    setHeld(null);
    setAbove(null);
    api.announce(t(S.home, { ring: nameOf(ring) }));
    flights.fly(ring, [...over(plan, flights.whereIs(ring), pole), ...down(plan, pole, sticks[pole].length - 1, () => api.sfx('drop'))]);
  };
  /** Puts the ring that is in hand on a stick. */
  const drop = (pole: number) => {
    if (held === null || isLocked) return;
    if (pole === held) return putBack();
    const by = { from: held, to: pole };
    const ring = topOf(held)!;
    if (allows(puzzle, sticks, by)) {
      const isEnd = perform(by);
      api.announce(t(S.placed, { ring: nameOf(ring), n: n(pole + 1) }));
      if (isEnd) onSolved(history.length);
      return;
    }
    const [from, small] = [held, topOf(pole)!];
    setHeld(null);
    setAbove(null);
    api.announce(t(S.slips));
    api.mascot('surprised', 900);
    const giggle = () => {
      setGiggling(ring);
      GIGGLE.forEach((pitch, i) => later(() => api.note(pitch, { instrument: 'flute', seconds: 0.08, volume: 0.5 }), i * 105));
      later(() => setGiggling((now) => (now === ring ? null : now)), 1000);
    };
    flights.fly(ring, [
      ...over(plan, flights.whereIs(ring), pole),
      ...slip(plan, pole, sticks[pole].length, shapes.get(ring)!, shapes.get(small)!, giggle),
      ...over(plan, { x: plan.xs[pole] + 9, y: plan.hover }, from),
      ...down(plan, from, sticks[from].length - 1, () => api.sfx('drop')),
    ]);
  };
  /** The ring in hand floats over another stick. */
  const lookAt = (pole: number, isPulled = false) => {
    if (held === null || above === pole || isLocked) return;
    setAbove(pole);
    if (!isPulled) flights.fly(topOf(held)!, over(plan, flights.whereIs(topOf(held)!), pole));
  };
  /** The finger carries it. */
  const pull = (x: number, y: number) => {
    if (held !== null && !isLocked) flights.pull(topOf(held)!, x, y);
  };

  /** Everything goes to where it was. */
  const rewind = (to: Sticks[]) => {
    if (!plan) return;
    const now = to.at(-1)!;
    const inHand = held === null ? undefined : topOf(held);
    setHistory(to);
    setHeld(null);
    setAbove(null);
    setAnswered(env.hint);
    now.forEach((rings, pole) =>
      rings.forEach((ring, place) => {
        if (sticks[pole][place] === ring && ring !== inHand) return;
        flights.fly(ring, [...over(plan, flights.whereIs(ring), pole), ...down(plan, pole, place, () => api.sfx('drop'))]);
      }),
    );
  };
  const undo = () => {
    if (isLocked) return;
    if (held !== null) return putBack();
    if (history.length < 2) return;
    api.sfx('whoosh');
    api.announce(t(S.undone));
    rewind(history.slice(0, -1));
  };
  const restart = () => {
    if (isLocked || history.length < 2) return;
    api.sfx('whoosh');
    rewind(history.slice(0, 1));
  };

  // Nothing stays in the air when somebody opens a menu.
  const letGo = useEffectEvent(putBack);
  useEffect(() => {
    if (env.paused && !env.reveal) letGo();
  }, [env.paused, env.reveal]);

  /* ---------- Help ---------- */

  const isAsked = env.hint > answered && !isDone && !env.reveal;
  const isInviting = !isTouched && !isDone && !env.reveal;
  const advice = useMemo(() => (isAsked || isInviting ? solve(puzzle, sticks, wish)[0] : undefined), [isAsked, isInviting, puzzle, sticks, wish]);
  const tip = isAsked && advice ? { ...advice, ring: sticks[advice.from].at(-1)!, hasPlace: env.hint > 1 } : null;
  const tell = useEffectEvent(() => {
    if (!tip) return;
    api.announce(tip.hasPlace ? t(S.tipPole, { ring: nameOf(tip.ring), n: n(tip.to + 1) }) : t(S.tipRing, { ring: nameOf(tip.ring) }));
    // The wrong ring is in hand: it makes room for the right one.
    if (held !== null && held !== tip.from) putBack();
  });
  useEffect(() => {
    if (env.hint > 0) tell();
  }, [env.hint]);

  /** Plays what is left, one move after the other. */
  const next = useEffectEvent((pause: number) => {
    const by = solve(puzzle, sticks, wish)[0];
    if (!by || !plan) return;
    perform(by);
    later(() => next(pause), pause);
  });
  const solution = useEffectEvent(() => {
    if (!plan) return;
    putBack();
    const way = solve(puzzle, sticks, wish);
    if (way.length === 0) return;
    if (env.reducedMotion) {
      const states = way.reduce<Sticks[]>((all, by) => [...all, move(all.at(-1)!, by)], [sticks]);
      const last = states.at(-1)!;
      setHistory((before) => [...before, ...states.slice(1)]);
      last.forEach((rings, pole) => rings.forEach((ring, place) => flights.put(ring, restAt(plan, pole, place), place)));
      return;
    }
    // Long towers go faster, so that nobody has to wait half a minute.
    const pause = Math.min(950, Math.max(400, 13_000 / way.length));
    flights.set(false, Math.min(1, pause / 900) / env.speed);
    later(() => next(pause), held === null ? 250 : 600);
  });
  const isReady = plan !== null;
  useEffect(() => {
    if (env.reveal && isReady) solution();
  }, [env.reveal, isReady]);

  return {
    sticks, held, above, tip, giggling, glad, flights, isDone, isLocked, finished, wish, nameOf,
    moves: history.length - 1,
    canUndo: !isLocked && (history.length > 1 || held !== null),
    canRestart: !isLocked && history.length > 1,
    /** Rings that call the child before the first touch. */
    inviting: isInviting ? (env.difficulty === 1 ? (advice ? [sticks[advice.from].at(-1)!] : []) : sticks.flatMap((rings) => rings.slice(-1))) : [],
    allows: (pole: number) => held !== null && allows(puzzle, sticks, { from: held, to: pole }),
    pick, drop, putBack, lookAt, pull, undo, restart, sing,
  };
}
export type Tower = ReturnType<typeof useTower>;
