// The rules of the palette: drops come and go, the spoon makes one colour of them, and the chameleon tells how close it is.
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import type { LocalizedText } from '@zero1/core';
import { heard, showPace, useEnding, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { adviseDrop, canBecomeRight, nearestRecipe } from './advice.ts';
import { distance } from './color.ts';
import type { Mood } from './Friend.tsx';
import { nameOf } from './names.ts';
import { dropsIn, mixPaint, only, PAINTS, type Paint, type Recipe } from './pigments.ts';
import { rightRecipes, type PaintRound } from './rounds.ts';
import { COLORS, MORE, S } from './strings.ts';
import { placeOf, type PoolView } from './usePool.ts';

/** From here on the chameleon is full of hope. */
const NEAR = 6;
/** Thick paint sounds deep. */
const PITCH: Record<Paint, number> = { red: 60, yellow: 64, blue: 67, white: 72, black: 55 };
const HINTS = {
  red: { more: MORE.moreRed, less: MORE.lessRed },
  yellow: { more: MORE.moreYellow, less: MORE.lessYellow },
  blue: { more: MORE.moreBlue, less: MORE.lessBlue },
  white: { more: MORE.moreWhite, less: MORE.lessWhite },
  black: { more: MORE.moreBlack, less: MORE.lessBlack },
};
/** What two paints make in equal parts, by the paints that are in it. */
const LESSONS: Record<string, LocalizedText> = {
  '11000': S.orangePaint, '01100': S.greenPaint, '10100': S.violetPaint,
  '10010': S.pinkPaint, '01010': S.lightYellowPaint, '00110': S.lightBluePaint,
  '10001': S.darkRedPaint, '01001': S.olivePaint, '00101': S.darkBluePaint, '00011': S.greyPaint,
};

const NOTHING: Recipe = PAINTS.map(() => 0);
const plus = (recipe: Recipe, paint: Paint, by: number): Recipe => recipe.map((drops, i) => drops + by * only(paint)[i]);

export interface Paints {
  /** What was stirred, and what still lies there as single drops. */
  mixed: Recipe;
  fresh: readonly Paint[];
}
export const allIn = ({ mixed, fresh }: Paints): Recipe => fresh.reduce((sum, paint) => plus(sum, paint, 1), mixed);

interface PaintOptions {
  round: PaintRound;
  env: StageEnv;
  api: StageApi;
  pool: PoolView;
  /** Lets a drop fall out of its tube to a place in the well, and tells when it lands. */
  drip(paint: Paint, place: { x: number; y: number }, landed: () => void): void;
  /** For the stars. */
  friend(): Element | null;
}

export function usePaint({ round, env, api, pool, drip, friend }: PaintOptions) {
  const { t, n, listOf, spoken } = useLocale();
  const { paused, reveal, hint, speed } = env;
  const { wanted, room, tolerance } = round;
  const rights = useMemo(() => rightRecipes(round), [round]);
  const goal = mixPaint(wanted);

  /** The ref is ahead of the screen, for fast fingers. */
  const latest = useRef<Paints>({ mixed: NOTHING, fresh: [] });
  const [paints, setPaints] = useState(latest.current);
  const [isStirring, setStirring] = useState(false);
  /** The chameleon is about to say something: about what was stirred, or about what is left without a drop. */
  const [toJudge, setToJudge] = useState<'stirred' | 'taken' | null>(null);
  const [isSolved, setSolved] = useState(false);
  const [isHeard, setHeard] = useState(false);
  const [verdict, setVerdict] = useState<{ text: LocalizedText; mood: Mood } | null>(null);
  /** Whoever touches a full palette sees what can be done about it. */
  const [isRefused, setRefused] = useState(false);
  const before = useRef(Infinity);
  /** Drops in the air. When everything changes before they land, they do not count any more: the pool shows them already. */
  const flight = useRef({ batch: 0, count: 0 });

  const total = dropsIn(allIn(paints));
  const isActive = !paused && !reveal && !isSolved && !isStirring && !toJudge;
  const change = (next: Paints) => {
    latest.current = next;
    setPaints(next);
    setRefused(false);
  };
  const tell = (now: Paints) => {
    const list = listOf(PAINTS.flatMap((paint, i) => (allIn(now)[i] > 0 ? `${t(COLORS[paint])} ${n(allIn(now)[i])}` : [])));
    api.announce(list ? t(S.drops, { list }) : t(S.clean));
  };
  const say = (text: LocalizedText) => api.say(spoken(text));
  const fall = (paint: Paint, landed = () => {}) => {
    const { batch } = flight.current;
    const { mixed, fresh } = latest.current;
    flight.current.count++;
    drip(paint, placeOf(dropsIn(mixed), fresh.length - 1, room), () => {
      if (batch !== flight.current.batch) return;
      flight.current.count--;
      pool.land(paint);
      landed();
    });
  };
  const forgetFlights = () => (flight.current = { batch: flight.current.batch + 1, count: 0 });

  /** False when nothing more fits on the palette. */
  const squeeze = (paint: Paint): boolean => {
    if (!isActive) return false;
    const now = latest.current;
    if (dropsIn(allIn(now)) >= room) {
      // Two drops are quickly done again, so the youngest ones simply go on with a clean palette.
      if (room > 2 || now.fresh.length > 0) {
        setRefused(true);
        void say(now.fresh.length > 0 ? MORE.stirNow : S.full);
        return false;
      }
      forgetFlights();
      pool.wipe();
      latest.current = { mixed: NOTHING, fresh: [] };
      setVerdict(null);
    }
    const next = { ...latest.current, fresh: [...latest.current.fresh, paint] };
    change(next);
    api.sfx('drop');
    fall(paint, () => api.note(PITCH[paint], { instrument: 'marimba', seconds: 0.4, volume: 0.7 }));
    tell(next);
    return true;
  };

  const takeBack = (paint: Paint) => {
    const { mixed, fresh } = latest.current;
    if (!isActive || allIn(latest.current)[PAINTS.indexOf(paint)] === 0) return;
    const at = fresh.lastIndexOf(paint);
    const next = at >= 0 ? { mixed, fresh: fresh.filter((_, i) => i !== at) } : { mixed: plus(mixed, paint, -1), fresh };
    change(next);
    forgetFlights();
    pool.show(next.mixed, next.fresh);
    api.note(PITCH[paint] - 5, { instrument: 'marimba', seconds: 0.3, volume: 0.4 });
    tell(next);
    if (dropsIn(allIn(next)) === 0) setVerdict(null);
    else if (at < 0 && next.fresh.length === 0) setToJudge('taken');
  };

  const wipe = () => {
    if (!isActive) return;
    forgetFlights();
    pool.wipe();
    api.sfx('whoosh');
    change({ mixed: NOTHING, fresh: [] });
    setVerdict(null);
    tell(latest.current);
  };

  const mixAll = () => {
    const mixed = allIn(latest.current);
    change({ mixed, fresh: [] });
    setStirring(false);
    setToJudge(reveal ? null : 'stirred');
  };
  /** Whatever is still in the air lands at once. */
  const stirPool = (done: () => void) => {
    if (flight.current.count > 0) {
      forgetFlights();
      pool.show(latest.current.mixed, latest.current.fresh);
    }
    pool.stir(done);
  };
  const stir = () => {
    if (!isActive || latest.current.fresh.length === 0) return;
    setStirring(true);
    api.sfx('turn');
    stirPool(mixAll);
  };

  const judge = useEffectEvent((by: 'stirred' | 'taken') => {
    setToJudge(null);
    const { mixed } = latest.current;
    const color = mixPaint(mixed);
    const far = distance(color, goal);
    if (far < tolerance) {
      setSolved(true);
      setVerdict({ text: S.same, mood: 'delighted' });
      api.attempt({ question: 'color', correct: true });
      api.sparkle(friend());
      api.announce(t(S.mixture, { color: t(COLORS[nameOf(color)]), close: t(S.same) }));
      const uses = mixed.map((drops) => (drops > 0 ? 1 : 0)).join('');
      const lesson = LESSONS[uses];
      const isPlain = new Set(mixed.filter((drops) => drops > 0)).size === 1;
      const words = lesson && isPlain ? spoken(lesson) : spoken(S.made, { color: spoken(COLORS[nameOf(color)]) });
      void heard(api.say(words), speed).then(() => setHeard(true));
      return;
    }
    const isNear = far < tolerance + NEAR;
    const text = isNear ? S.near : far < before.current - 2 && before.current < Infinity ? S.closer : S.far;
    before.current = far;
    setVerdict({ text, mood: isNear ? 'hopeful' : 'puzzled' });
    // Looking at half a mixture is a good idea and no mistake, and neither is taking a drop away. Something that has to go again is one.
    if (by === 'stirred' && !canBecomeRight(rights, mixed)) api.attempt({ question: 'color', correct: false });
    api.announce(t(S.mixture, { color: t(COLORS[nameOf(color)]), close: t(text) }));
    void say(text);
  });
  useEffect(() => {
    if (toJudge && !paused && !reveal) judge(toJudge);
  }, [toJudge, paused, reveal]);

  /* ---------- Help ---------- */

  const now = allIn(paints);
  const isReady = !isSolved && paints.fresh.length > 0 && rights.some((recipe) => recipe.every((drops, i) => drops === now[i]));
  const advice = hint > 0 && !reveal && !isSolved && !isStirring && !isReady ? adviseDrop(rights, now) : null;

  const explain = useEffectEvent(() => {
    if (reveal || isSolved) return;
    if (advice) void say(HINTS[PAINTS[advice.index]][advice.way]);
    else if (isReady) void say(MORE.stirNow);
  });
  useEffect(() => {
    if (hint > 0) explain();
  }, [hint]);

  const showStep = useEffectEvent((step: number) => {
    const drops = PAINTS.flatMap((paint, i) => Array.from({ length: wanted[i] }, () => paint));
    if (step === 0) {
      setStirring(false);
      setToJudge(null);
      setVerdict(null);
      forgetFlights();
      pool.show(NOTHING, []);
      change({ mixed: NOTHING, fresh: [] });
    } else if (step <= drops.length) {
      const paint = drops[step - 1];
      change({ ...latest.current, fresh: [...latest.current.fresh, paint] });
      fall(paint);
    } else {
      stirPool(() => {
        change({ mixed: wanted, fresh: [] });
        setVerdict({ text: S.same, mood: 'delighted' });
      });
    }
  });
  useEffect(() => {
    if (!reveal) return;
    const steps = dropsIn(wanted) + 2;
    const pace = showPace(steps + 1, 800);
    const timers = Array.from({ length: steps }, (_, step) => setTimeout(() => showStep(step), (step * pace) / Math.max(1, speed)));
    return () => timers.forEach(clearTimeout);
  }, [reveal, wanted, speed]);

  useEnding(isSolved, isHeard, env, api);
  const isEmpty = dropsIn(paints.mixed) === 0;
  const skin = mixPaint(paints.mixed);
  return {
    now, total, isActive, isSolved, verdict, hasFresh: paints.fresh.length > 0, squeeze, takeBack, wipe, stir,
    skin: isEmpty ? null : skin,
    /** Drops wait beside each other. */
    callsSpoon: isActive && paints.fresh.length > 0 && total > 1,
    callsSponge: isActive && isRefused && paints.fresh.length === 0,
    advice,
    /** The drops of the recipe that helps from here, when two hints were asked for. */
    recipe: hint > 1 && !reveal && !isSolved ? nearestRecipe(rights, now) : reveal ? wanted : null,
  };
}
