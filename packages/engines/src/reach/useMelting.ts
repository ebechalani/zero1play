// What happens at the table with the stones, step by step.
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { showPace, useEnding, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { StonesRound } from './plan.ts';
import { HEAVIEST, type Sign, type Task } from './stones.ts';
import { S } from './strings.ts';
import { advise, begin, bowlOf, canStepBack, isFull, isReached, meltBowls, put, stepBack, stepsToShow, stoneOf, takeOut } from './table.ts';

/** - `open`: the child plays  - `melting`: two stones run together  - `made`: the new stone lies in the machine  - `reached`: it is where it belongs */
export type Phase = 'open' | 'melting' | 'made' | 'reached';

/** Milliseconds. */
const LASTS: Record<Exclude<Phase, 'open'>, number> = { melting: 520, made: 620, reached: 1500 };
const REVEAL = 800;
/** One sum of the solution, from the first look to the new stone. */
const WHOLE = REVEAL + LASTS.melting + LASTS.made;
const SHAKE = 700;
const NOTE = 6000;

export function useMelting({ stones, goal, signs, mode }: StonesRound, env: StageEnv, api: StageApi) {
  const { t, n, spoken } = useLocale();
  const task = useMemo<Task>(() => ({ goal, signs, all: mode === 'twenty-four' }), [goal, signs, mode]);
  const [table, setTable] = useState(() => begin(stones, signs));
  const [phase, setPhase] = useState<Phase>('open');
  const [note, setNote] = useState<string | null>(null);
  const [refused, setRefused] = useState<Sign | 'all' | 'stones' | null>(null);
  const [isHeard, setHeard] = useState(false);
  useEnding(phase === 'reached' && !env.reveal, isHeard, env, api);

  const mayPlay = phase === 'open' && !env.paused && !env.reveal;
  const isStuck = phase === 'open' && table.stones.length === 1;
  const advice = useMemo(() => (env.hint > 0 && phase === 'open' ? advise(table, task) : null), [env.hint, phase, table, task]);

  const tell = (words: string, aloud: string) => {
    setNote(words);
    api.announce(words);
    void api.say(aloud);
  };
  const shake = (what: Sign | 'all' | 'stones') => {
    setRefused(what);
    api.sfx('bump');
  };
  useEffect(() => {
    if (refused === null) return;
    const timer = setTimeout(() => setRefused(null), SHAKE / env.speed);
    return () => clearTimeout(timer);
  }, [refused, env.speed]);

  // A note lies over the sums. Only the one about a dead end stays until somebody goes back.
  useEffect(() => {
    if (note === null || isStuck || env.paused) return;
    const timer = setTimeout(() => setNote(null), NOTE / env.speed);
    return () => clearTimeout(timer);
  }, [note, isStuck, env.paused, env.speed]);

  /** Both stones and a sign are there. */
  const tryToMelt = (next: typeof table) => {
    const melted = meltBowls(next, signs);
    if (melted === null) return setTable(next);
    if (typeof melted !== 'string') {
      setTable(next);
      return setPhase('melting');
    }
    const [a, b] = next.bowls.map((id) => stoneOf(next, id)!.value);
    const values: Record<string, string> = melted === 'tooBig' ? { n: n(HEAVIEST) } : { a: n(a), b: n(b) };
    tell(t(S[melted], values), spoken(S[melted], values));
    shake(next.sign!);
    // The stones change places, so that the next try can work.
    const bowls = melted === 'turned' ? ([next.bowls[1], next.bowls[0]] as const) : next.bowls;
    setTable({ ...next, bowls, sign: signs.length === 1 ? next.sign : null });
  };

  /* ---------- What the child does ---------- */

  /** A stone was put somewhere. Another stone is a place, too: then both go into the machine. */
  const drop = (id: string, targetId: string) => {
    if (!mayPlay) return false;
    setNote(null);
    const [kind, at] = targetId.split('-');
    const value = n(stoneOf(table, id)!.value);
    if (kind === 'bowl') {
      api.announce(t(S.isIn, { n: value }));
      return tryToMelt(put(table, id, Number(at)));
    }
    const there = table.stones.find(({ home, id: other }) => home === Number(at) && other !== id && bowlOf(table, other) < 0);
    if (there && bowlOf(table, id) < 0) return tryToMelt(put(put(table, there.id, 0), id, 1));
    api.announce(t(S.isOut, { n: value }));
    setTable(takeOut(table, id));
  };
  /** One tap is enough: into the machine, and out again. */
  const placeFor = (id: string): string | null => {
    if (bowlOf(table, id) >= 0) return `dent-${stoneOf(table, id)!.home}`;
    const free = table.bowls.indexOf(null);
    if (free >= 0) return `bowl-${free}`;
    // Two stones wait for a sign.
    shake('all');
    return null;
  };
  const chooseSign = (sign: Sign) => {
    if (!mayPlay) return;
    setNote(null);
    api.sfx('tap');
    if (signs.length === 1) return isFull(table) ? tryToMelt(table) : undefined;
    tryToMelt({ ...table, sign: table.sign === sign && !isFull(table) ? null : sign });
  };
  /** Whoever touches something else sees what can be touched. */
  const nudge = () => {
    if (mayPlay) shake('stones');
  };
  /** The friend says which number is missing. */
  const ask = () => {
    if (!mayPlay) return;
    api.sfx('tap');
    void api.say(String(goal));
  };
  const goBack = () => {
    if (!mayPlay) return;
    setNote(null);
    api.sfx('flip');
    setTable(stepBack(table));
  };
  const goToStart = () => {
    if (!mayPlay) return;
    setNote(null);
    api.sfx('whoosh');
    setTable(begin(stones, signs));
  };

  /* ---------- What happens by itself ---------- */

  const next = useEffectEvent(() => {
    if (phase === 'open') {
      setNote(null);
      // The solution goes on from where the child is, when it can.
      const { next: step } = advise({ ...table, bowls: [null, null] }, task);
      if (!step) return setTable(begin(stones, signs));
      const [a, b] = step.ids;
      setTable({ ...put(put({ ...table, bowls: [null, null] }, a, 0), b, 1), sign: step.sign });
      return setPhase('melting');
    }
    if (phase === 'melting') {
      const melted = meltBowls(table, signs);
      if (melted === null || typeof melted === 'string') return setPhase('open');
      setTable(melted);
      setPhase('made');
      const { a, sign, b, result } = melted.steps.at(-1)!;
      api.note(67, { instrument: 'marimba' });
      api.note(result === goal ? 79 : 72, { instrument: 'marimba' });
      return api.announce(t(S.equals, { a: n(a), sign: t(S[sign]), b: n(b), n: n(result) }));
    }
    if (phase === 'made') {
      if (isReached(table, task)) {
        setPhase('reached');
        api.attempt({ question: 'goal', correct: true });
        return api.announce(t(S.happy, { n: n(goal) }));
      }
      setPhase('open');
      if (env.reveal) return;
      const result = table.steps.at(-1)!.result;
      if (table.stones.length === 1) {
        api.attempt({ question: 'goal', correct: false });
        tell(t(S.stuck, { n: n(result) }), spoken(S.stuck, { n: n(result) }));
      } else if (result === goal) tell(t(S.notAll, { n: n(result) }), spoken(S.notAll, { n: n(result) }));
      return;
    }
    setHeard(true);
  });
  /** The solution is never slower than the player allows, however many sums it takes. */
  const sums = useRef<number | null>(null);
  if (env.reveal) sums.current ??= stepsToShow(table, stones, task);
  const speed = env.reveal ? WHOLE / showPace(sums.current ?? 1, WHOLE / env.speed) : env.speed;
  const waits = env.reveal || !env.paused;
  useEffect(() => {
    if (!waits || (phase === 'open' && !env.reveal)) return;
    const timer = setTimeout(() => next(), (phase === 'open' ? REVEAL : LASTS[phase]) / speed);
    return () => clearTimeout(timer);
  }, [phase, waits, env.reveal, speed, table]);

  return {
    table, phase, note, refused, mayPlay, advice, isStuck, speed,
    canGoBack: canStepBack(table),
    drop, placeFor, chooseSign, goBack, goToStart, nudge, ask,
  };
}
