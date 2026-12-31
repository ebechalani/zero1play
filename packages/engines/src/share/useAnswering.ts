// "How many does each one get, and how many are left?" Every number is tried out on the table: with too
// many the last ones get nothing, with too few something stays on the platter. The right one is dealt out.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { heard, showPace, useEnding, type StageProps } from '@zero1/engine-sdk';
import type { ShareConfig, ShareRound } from './logic.ts';
import { allTogether, isShared, move, nextMove, solutionFrom, tryOut, type Laid } from './sharing.ts';
import { S } from './strings.ts';
import { useVoice } from './useVoice.ts';

/** `each` and `rest` are the two questions. Then everything is dealt out. */
export type Phase = 'each' | 'rest' | 'dealing';

/** Milliseconds for which a number that does not fit can be looked at. */
const LOOKING = 3200;
/** For dealing out everything, and between two things. */
const DEALING = 3000;
const QUICKLY = 130;

export function useAnswering({ round, env, api }: Pick<StageProps<ShareConfig, ShareRound>, 'round' | 'env' | 'api'>, stage: { current: HTMLElement | null }) {
  const { count, each, rest, restChoices } = round;
  const { paused, reveal, speed } = env;
  const { say, ring, knock, cheer } = useVoice(api);
  const [phase, setPhase] = useState<Phase>('each');
  const [laid, setLaid] = useState<Laid>(() => allTogether(round));
  /** The number that is being tried out. */
  const [trial, setTrial] = useState<number | null>(null);
  /** The rest was wrong once. Now everybody has got something, and what is left can be counted. */
  const [isOpen, setOpen] = useState(false);
  const [isHeard, setHeard] = useState(false);
  /** How many hints there were when the second question began. They do not count for it. */
  const [usedHints, setUsedHints] = useState(0);
  const isDealing = phase === 'dealing' || reveal;
  const isDone = isDealing && isShared(laid, round);

  const clear = () => {
    setTrial(null);
    if (!isOpen) setLaid(allTogether(round));
  };
  const endTrial = useEffectEvent(clear);
  useEffect(() => {
    if (trial === null || paused || reveal) return;
    const timer = setTimeout(endTrial, LOOKING / speed);
    return () => clearTimeout(timer);
  }, [trial, paused, reveal, speed]);

  const miss = (value: number) => {
    if (phase === 'each') {
      setTrial(value);
      setLaid(tryOut(round, value));
      return void say(value > each ? S.notEnough : S.enough);
    }
    setOpen(true);
    setLaid(tryOut(round, each));
  };
  const right = () => {
    clear();
    if (phase === 'rest' || restChoices.length === 0) return setPhase('dealing');
    setPhase('rest');
    setUsedHints(env.hint);
    void say(S.howManyLeft);
  };

  const pace = useRef(0);
  const deal = useEffectEvent(() => {
    const next = nextMove(laid, round);
    if (!next) return;
    if (next.to === 'jar') knock();
    else if (typeof next.to === 'number') ring(laid.plates[next.to].length + 1);
    setLaid(move(laid, next.thing, next.to));
  });
  const prepare = useEffectEvent(() => {
    const steps = solutionFrom(laid, round).length;
    pace.current = reveal ? showPace(steps, QUICKLY / speed) : Math.min(QUICKLY, DEALING / Math.max(1, steps)) / speed;
  });
  useEffect(() => {
    if (isDealing) prepare();
  }, [isDealing]);
  useEffect(() => {
    if (!isDealing || isDone || (paused && !reveal)) return;
    const timer = setTimeout(deal, env.reducedMotion ? 0 : pace.current);
    return () => clearTimeout(timer);
  }, [isDealing, isDone, paused, reveal, laid, env.reducedMotion]);

  const finish = useEffectEvent(() => {
    if (reveal) return;
    cheer();
    for (const plate of stage.current!.querySelectorAll('.share-plate')) api.sparkle(plate);
    void heard(rest > 0 ? say(S.sameAndRest, { n: each, rest }) : say(S.same, { n: each }), speed).then(() => setHeard(true));
  });
  useEffect(() => {
    if (isDone) finish();
  }, [isDone]);
  useEnding(phase === 'dealing', isHeard, env, api);

  return {
    greet: (friend: number) => ring(friend + 1),
    phase, laid, trial: isDealing ? null : trial, isDone, isDealing, miss, right,
    hint: Math.max(0, env.hint - usedHints),
    isActive: !paused && !isDealing,
    isUntouched: laid.platter.length === count,
  };
}
