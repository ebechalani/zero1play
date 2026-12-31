// The game itself: which windows are lit, what a press does, help, and the end.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { heard, showPace, useEnding, type StageProps } from '@zero1/engine-sdk';
import { pluralForm, useLocale } from '@zero1/i18n';
import { cellsOf, countOf, press, shortest, wayAfter, withPress } from './house.ts';
import { goalOf, type LightsConfig, type LightsRound } from './logic.ts';
import { FEWEST, LIT, RIDDLE, S } from './strings.ts';
import { useTimers } from './useTimers.ts';

/** One tone for each row of windows, the attic highest. They sound well together, whatever is pressed. */
const TONES = [84, 81, 79, 76, 74];
/** Pitch and milliseconds. */
const LULLABY = [[79, 0], [76, 330], [72, 660]] as const;
const SNORES = [[43, 0], [50, 650]] as const;
const FANFARE = [[72, 0], [76, 130], [79, 260], [84, 390], [79, 560], [84, 690]] as const;
/** Milliseconds for one press of a shown solution. */
const PACE = 900;
/** Milliseconds. The last press is heard before the tune, the tune before the friends speak, and the snoring after that. */
const [PRESS, TUNE, SNORING] = [320, 950, 1000];

/** Kindly: whoever thinks a little while pressing manages with so many. */
export const fewFor = (best: number) => best * 2 + 2;

export function useHouse({ round, roundIndex, env, api }: Pick<StageProps<LightsConfig, LightsRound>, 'round' | 'roundIndex' | 'env' | 'api'>) {
  const { t, tn, n, lang, spoken } = useLocale();
  const goal = goalOf(round);
  const [presses, setPresses] = useState<readonly number[]>([]);
  /** Two quick taps come between two pictures of the screen, and both of them count. */
  const now = useRef(presses);
  const litAfter = (cells: readonly number[]) => press(round, round.lit, cells);
  const lit = litAfter(presses);
  const isDone = lit === goal;
  /** What was pressed last, and how often something was: the change spreads from there. */
  const [last, setLast] = useState<{ cell: number; count: number } | null>(null);
  /** The windows of the shortest way, while help is wanted. */
  const [way, setWay] = useState(0);
  const [isHeard, setHeard] = useState(false);

  // A shown solution runs until the player goes on.
  const { after, wait } = useTimers(env.paused && !env.reveal);
  const later = (what: () => void, ms: number) => after(ms / env.speed, what);
  const calm = (ms: number) => wait(ms / env.speed);
  const sing = (tune: readonly (readonly [number, number])[], instrument: 'celesta' | 'flute' | 'marimba', volume: number, seconds = 0.6) =>
    tune.forEach(([pitch, ms]) => later(() => api.note(pitch, { instrument, volume, seconds }), ms));

  const place = (cell: number) => ({ row: n(Math.floor(cell / round.size) + 1), column: n((cell % round.size) + 1) });

  /** The house is as everybody wants it. */
  const celebrate = () => (round.goal === 'party' ? sing(FANFARE, 'marimba', 0.7, 0.4) : sing(LULLABY, 'celesta', 0.7));
  /** One after the other. Each `calm` also ends it all when the child has left. */
  const end = async (count: number) => {
    await calm(PRESS);
    celebrate();
    await calm(TUNE);
    await heard(api.say(t(round.goal === 'sleep' ? S.goodNight : S.hooray)), env.speed);
    await calm(0);
    if (round.goal === 'sleep') {
      sing(SNORES, 'flute', 0.3, 0.7);
      await calm(SNORING);
    }
    // The youngest do not count.
    if (env.difficulty > 1) {
      const [phrase, number] = count <= round.best ? ([FEWEST, count] as const) : ([RIDDLE, round.best] as const);
      await heard(api.say(spoken(pluralForm(phrase, number, lang), { count: n(number) })), env.speed);
    }
    setHeard(true);
  };
  const finish = (count: number) => {
    // The tune is the reward, so no other sound is needed.
    api.attempt({ question: 'house', correct: true, quiet: true });
    api.attempt({ question: 'few presses', correct: count <= fewFor(round.best), quiet: true });
    api.mascot('happy', 1300);
    void end(count);
  };
  useEnding(isDone, isHeard, env, api);

  const perform = (cell: number) => {
    const next = withPress(now.current, cell);
    const lights = litAfter(next);
    now.current = next;
    setPresses(next);
    setLast((before) => ({ cell, count: (before?.count ?? 0) + 1 }));
    api.sfx('flip');
    const tone = TONES[Math.floor(cell / round.size)]!;
    const isOn = Boolean(lights & (1 << cell));
    sing([[tone, 0], [tone + (isOn ? 5 : -5), 110]], 'celesta', 0.6, 0.3);
    return { next, after: lights };
  };

  const pressWindow = (cell: number) => {
    if (env.paused || env.reveal || litAfter(now.current) === goal) return;
    const { next, after } = perform(cell);
    // One hint is good for one press; all the moons stay until the end.
    setWay((before) => (!before || (env.hint < 2 && before & (1 << cell)) ? 0 : wayAfter(round, before, cell, after, goal)));
    api.announce(tn(LIT, countOf(after)));
    if (after === goal) finish(next.length);
  };
  const restart = () => {
    if (env.paused || env.reveal || isDone) return;
    now.current = [];
    setPresses([]);
    setLast(null);
    if (way) setWay(shortest(round, round.lit, goal)!);
    api.sfx('whoosh');
    api.announce(tn(LIT, countOf(round.lit)));
  };

  /* ---------- Help ---------- */

  const help = useEffectEvent((hint: number) => {
    if (isDone) return;
    const best = shortest(round, lit, goal)!;
    setWay(best);
    api.announce(hint > 1 ? t(round.goal === 'sleep' ? S.tips : S.partyTips) : t(S.tip, place(cellsOf(best)[0]!)));
  });
  useEffect(() => {
    if (env.hint > 0) help(env.hint);
  }, [env.hint]);

  /** Presses what is left, one window after the other. */
  const next = useEffectEvent((rest: readonly number[], pause: number) => {
    const [cell, ...others] = rest;
    if (cell === undefined) return celebrate();
    perform(cell);
    setWay((before) => before & ~(1 << cell));
    later(() => next(others, pause), pause);
  });
  const solve = useEffectEvent(() => {
    const best = shortest(round, litAfter(now.current), goal)!;
    const rest = cellsOf(best);
    setWay(best);
    // `later` waits longer for those who like it slow, but the player does not.
    const pause = showPace(rest.length + 1, PACE / env.speed) * env.speed;
    later(() => next(rest, pause), pause);
  });
  useEffect(() => {
    if (env.reveal) solve();
  }, [env.reveal]);

  const isTouched = presses.length > 0 || last !== null;
  const isInviting = roundIndex === 0 && !isTouched && !way && !env.reveal;
  const [shown] = cellsOf(way);
  return {
    lit, isDone, last, place, restart,
    press: pressWindow,
    isLocked: env.paused || env.reveal || isDone,
    canRestart: presses.length > 0 && !isDone && !env.reveal,
    /** The first hint shows one window, the second one all of them. */
    moons: env.hint > 1 || env.reveal ? way : way && shown !== undefined ? 1 << shown : 0,
    /** At the very beginning something calls: the right window at the first level, later all that have to change. */
    inviting: !isInviting ? 0 : env.difficulty === 1 ? 1 << cellsOf(shortest(round, lit, goal)!)[0]! : lit ^ goal,
  };
}
