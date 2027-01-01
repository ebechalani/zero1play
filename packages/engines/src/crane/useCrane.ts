import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { useLater, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { CraneConfig, CraneRound } from './logic.ts';
import { S } from './strings.ts';
import { useAdvice } from './useAdvice.ts';
import { advise, distance, hasMadeWay, nextTo, solve, spotOf, towards, waysFrom, type Direction } from './world.ts';

/** Milliseconds at normal speed: one press of an arrow, and one place of a longer way. */
const STEP = 230;
export const RUN = 150;
/** Before the crane goes to the next thing by itself. */
const BREATH = { first: 650, next: 700 } as const;
/** So long the crane waits with a thing that stands right and is not moved. Somebody has only tapped it. */
const PATIENCE = 6000;
/** All moves of the solution together. The player goes on a little later. */
const SHOW = 5000;
/** Whoever needs that many times the least number of moves, and a few more, is looking for the way. */
const LOST = { times: 3, more: 4 } as const;

/** The last thing that the crane did. Every one has its own number, so that the same movement can come twice. */
export interface Motion {
  key: number;
  kind: 'rest' | 'step' | 'bump' | 'travel' | 'pick' | 'land' | 'honk';
  direction?: Direction;
  ms: number;
  /** What was bumped into: the number of a thing, or a post. */
  against?: { thing: number } | { post: number } | null;
}

/** Everything the crane does, and what it tells the player. The stage only draws it. */
export function useCrane({ round, env, api }: Pick<StageProps<CraneConfig, CraneRound>, 'round' | 'env' | 'api'>) {
  const { things } = round;
  const { t, n, spoken } = useLocale();
  const { later } = useLater(env.held);
  const goals = useMemo(() => things.map(({ goal }) => goal), [things]);
  const [places, setPlaces] = useState(() => things.map(({ start }) => start));
  /** The thing on the magnet, and the one to which the crane is on its way. */
  const [held, setHeld] = useState<number | null>(null);
  const [target, setTarget] = useState<{ thing: number; ms: number } | null>(null);
  /** Where the magnet is. Null: it still waits in its corner. */
  const [at, setAt] = useState<number | null>(null);
  /** Where a finger points. The crane brings its thing there, place by place. */
  const [aim, setAim] = useState<number | null>(null);
  const [motion, setMotion] = useState<Motion>({ key: 0, kind: 'rest', ms: 0 });
  /** Somebody has steered. Until then the joystick invites. */
  const [hasSteered, setSteered] = useState(false);
  const movedAt = useRef(-Infinity);
  /** Each of them calls a sound off. */
  const giggles = useRef<(() => void)[]>([]);
  /** What was told about each thing, how often it was moved (altogether, and since it was picked up), and where it was picked up. */
  const told = useRef(things.map(({ start }) => ({ right: false, wrong: false, moves: 0, now: 0, from: start })));

  const isHome = (thing: number) => places[thing] === goals[thing];
  const isDone = held === null && target === null && places.every((place, i) => place === goals[i]);
  const isActive = !env.paused && !env.reveal && !isDone;
  const others = (thing: number) => places.filter((_, i) => i !== thing);
  const nameOf = (thing: number) => t(env.resource(things[thing].id)?.name);
  const cellOf = (place: number) => {
    const { x, y } = spotOf(round, place);
    return { x: n(x + 1), y: n(y + 1) };
  };
  const show = (next: Omit<Motion, 'key'>) => setMotion(({ key }) => ({ ...next, key: key + 1 }));

  /* ---------- What the player hears ---------- */

  /** True when the player has answered with a sound. Then no other one is needed. */
  const report = (thing: number, correct: boolean): boolean => {
    const known = told.current[thing];
    if (known.right || (!correct && known.wrong)) return false;
    known[correct ? 'right' : 'wrong'] = true;
    api.attempt({ question: `thing-${thing}`, correct });
    return true;
  };
  /** Whoever turns to another thing says: this one stands right. If its place is closed, or if it has let the next one pass, it only stepped aside. */
  const leave = (thing: number, next: number): boolean => {
    const { now, from } = told.current[thing];
    if (now === 0 || isHome(thing) || hasMadeWay(round, places, goals, thing, from, next)) return false;
    return waysFrom(round, others(thing), places[thing]).has(goals[thing]) && report(thing, false);
  };

  /* ---------- Moves ---------- */

  const send = (thing: number, isHurried = false) => {
    if (!isActive || thing === held || thing === target?.thing) return;
    if (held !== null && !leave(held, thing)) api.sfx('drop');
    const far = at === null ? 3 : distance(round, at, places[thing]);
    const ms = (isHurried ? 140 + far * 35 : 300 + far * 75) / env.speed;
    setHeld(null);
    setAim(null);
    setTarget({ thing, ms });
    setAt(places[thing]);
    show({ kind: 'travel', ms });
  };
  const pickUp = useEffectEvent((thing: number) => {
    Object.assign(told.current[thing], { now: 0, from: places[thing] });
    setTarget(null);
    setHeld(thing);
    api.sfx('pick');
    api.announce(`${t(S.carries, { name: nameOf(thing) })}. ${t(S.cell, cellOf(places[thing]))}`);
    show({ kind: 'pick', ms: 200 / env.speed });
  });
  useEffect(() => {
    if (!target || env.paused) return;
    const timer = setTimeout(() => pickUp(target.thing), target.ms);
    return () => clearTimeout(timer);
  }, [target, env.paused]);

  const land = (thing: number) => {
    setHeld(null);
    setAim(null);
    if (!report(thing, true)) api.sfx('drop');
    api.announce(t(S.home, { name: nameOf(thing) }));
    show({ kind: 'land', ms: 220 / env.speed });
  };
  const bump = (direction: Direction, place: number | null) => {
    const thing = place === null ? -1 : places.indexOf(place);
    api.sfx('bump');
    // Two who bump into each other giggle, and a post sounds like wood.
    giggles.current.forEach((forget) => forget());
    if (thing >= 0) giggles.current = [79, 83, 79, 86].map((pitch, i) => later(() => api.note(pitch, { instrument: 'xylophone', seconds: 0.12, volume: 0.45 }), 70 + i * 75));
    else if (place !== null) api.note(55, { instrument: 'marimba', seconds: 0.3, volume: 0.6 });
    api.announce(place === null ? t(S.edge) : t(S.blocked, { name: thing >= 0 ? nameOf(thing) : t(S.post) }));
    show({ kind: 'bump', direction, ms: 320 / env.speed, against: thing >= 0 ? { thing } : place === null ? null : { post: place } });
  };

  /** This way is over. The finger may have pointed further a moment ago, and that counts. */
  const stopAiming = () => setAim((now) => (now === aim ? null : now));
  /** One place further. False when the way is over: something was in the way, or the thing has arrived. */
  const step = (direction: Direction, pace = STEP): boolean => {
    if (!isActive) return false;
    // Nothing to steer yet: the crane hurries to the next thing, or it is on its way already.
    if (held === null || target) {
      if (!target) send(nextThing(), true);
      return false;
    }
    movedAt.current = performance.now();
    setSteered(true);
    const next = nextTo(round, places[held], direction);
    if (next === null || round.posts.includes(next) || places.includes(next)) {
      stopAiming();
      bump(direction, next);
      return false;
    }
    setPlaces(places.with(held, next));
    setAt(next);
    // A finger may lead a thing across its place to somewhere else.
    const isArriving = next === goals[held] && (aim === null || aim === next);
    if (!isArriving) api.sfx('step');
    show({ kind: 'step', direction, ms: pace / env.speed });
    const known = told.current[held];
    known.moves += 1;
    known.now += 1;
    if (isArriving) {
      land(held);
      return false;
    }
    if (known.moves > things[held].least * LOST.times + LOST.more) report(held, false);
    api.announce(t(S.cell, cellOf(next)));
    return true;
  };

  /** Longer ways: one place after the other, as long as somebody points further. */
  const follow = useEffectEvent(() => {
    if (aim === null || held === null) return;
    const direction = towards(round, others(held), places[held], aim);
    if (direction) step(direction, RUN);
    else stopAiming();
  });
  useEffect(() => {
    if (aim === null || held === null || !isActive) return;
    const timer = setTimeout(follow, Math.max(0, movedAt.current + RUN / env.speed - performance.now()));
    return () => clearTimeout(timer);
  }, [aim, held, places, isActive, env.speed]);

  /* ---------- The next thing ---------- */

  /** The nearest one that can go home now. If they all block each other, the one that has to step aside. */
  const nextThing = () => {
    const waiting = [...things.keys()].filter((thing) => !isHome(thing));
    const free = waiting.filter((thing) => waysFrom(round, others(thing), places[thing]).has(goals[thing]));
    const far = (thing: number) => distance(round, at ?? 0, places[thing]);
    return free.sort((a, b) => far(a) - far(b))[0] ?? advise(round, places, goals, null)?.thing ?? waiting[0];
  };
  const goOn = useEffectEvent(() => send(nextThing()));
  const isIdle = isActive && held === null && target === null;
  useEffect(() => {
    if (!isIdle) return;
    const timer = setTimeout(goOn, (at === null ? BREATH.first : BREATH.next) / env.speed);
    return () => clearTimeout(timer);
  }, [isIdle, at, env.speed]);
  const isStuck = isActive && aim === null && held !== null && isHome(held);
  useEffect(() => {
    if (!isStuck) return;
    const timer = setTimeout(goOn, PATIENCE);
    return () => clearTimeout(timer);
  }, [isStuck, held]);
  /** For keys: one thing after the other, those that are right come last. */
  const skip = () => {
    const from = held ?? target?.thing ?? -1;
    const row = [...things.keys()].map((_, i) => (from + 1 + i) % things.length).filter((thing) => thing !== from);
    const next = row.find((thing) => !isHome(thing)) ?? row[0];
    if (next !== undefined) send(next);
  };

  /* ---------- The solution ---------- */

  const showAnswer = useEffectEvent(() => {
    const trips = solve(round, places, goals);
    // A very full yard that nobody can put right by the rules of the crane: then the plan has to be enough.
    if (!trips) return setPlaces(goals);
    const now = [...places];
    let carried = held;
    const deeds: (() => void)[] = [];
    let units = 0;
    /** Each deed takes a few units of time. */
    const plan = (length: number, deed: (ms: number) => void) => {
      deeds.push(() => deed(length * unit));
      for (let i = 1; i < length; i++) deeds.push(() => {});
      units += length;
    };
    for (const { thing, way, to } of trips) {
      if (carried !== thing) {
        plan(3, (ms) => {
          setHeld(null);
          setAt(now[thing]);
          show({ kind: 'travel', ms: ms * 0.9 });
        });
        plan(1, (ms) => {
          setHeld(thing);
          show({ kind: 'pick', ms });
        });
      }
      for (const direction of way) {
        plan(1, (ms) => {
          now[thing] = nextTo(round, now[thing], direction)!;
          setPlaces([...now]);
          setAt(now[thing]);
          api.sfx('step');
          show({ kind: 'step', direction, ms });
        });
      }
      const isLast = to === goals[thing];
      plan(1, (ms) => {
        if (isLast) setHeld(null);
        api.sfx('drop');
        show({ kind: isLast ? 'land' : 'rest', ms });
      });
      carried = isLast ? null : thing;
    }
    const unit = Math.min((RUN * 1.5) / env.speed, SHOW / Math.max(1, units));
    setAim(null);
    setTarget(null);
    const plans = deeds.map((deed, i) => later(deed, 250 + i * unit));
    return () => plans.forEach((forget) => forget());
  });
  useEffect(() => (env.reveal ? showAnswer() : undefined), [env.reveal]);

  /* ---------- Help ---------- */

  const advice = useAdvice({
    round, env, places, goals, current: held ?? target?.thing ?? null,
    onHelp({ thing, to, showsPlace }) {
      const name = spoken(env.resource(things[thing].id)?.name);
      void api.say(spoken(showsPlace ? S.here : S.notHome, { name }));
      if (showsPlace) api.announce(t(S.cell, cellOf(to)));
      // The crane shows which one it is.
      send(thing);
    },
  });

  return {
    places, held, at, aim, motion, isDone, isActive, hasSteered, advice, isHome,
    heading: target?.thing ?? null,
    send, step, skip,
    /** A finger points at a place for the thing on the magnet. */
    lead(place: number | null) {
      if (isActive) setAim(place);
    },
    honk() {
      api.note(67, { instrument: 'trumpet', seconds: 0.14, volume: 0.5 });
      api.note(72, { instrument: 'trumpet', seconds: 0.14, volume: 0.5 });
      show({ kind: 'honk', ms: 300 / env.speed });
    },
    /** The last move is long enough ago for the next one, when somebody holds a key or a button. */
    isReady: () => performance.now() - movedAt.current >= RUN / env.speed,
  };
}
export type Crane = ReturnType<typeof useCrane>;
