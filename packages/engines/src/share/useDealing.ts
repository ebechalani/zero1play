// Dealing out by hand: what a touch does, when it is fair, and what helps.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { heard, showPace, useEnding, type Drop, type StageProps } from '@zero1/engine-sdk';
import type { ShareConfig, ShareRound } from './logic.ts';
import { allTogether, at, isRestLeft, isShared, missing, move, nextMove, nextThing, placeOf, solutionFrom, type Laid, type Place } from './sharing.ts';
import { S } from './strings.ts';
import { placeOfTarget, thingOf } from './Table.tsx';
import { usePace } from './usePace.ts';
import { useVoice } from './useVoice.ts';

/** Milliseconds between two things that are dealt out by the button. */
const DEALING = 110;
/** Between two steps of the solution, when there are few. */
const SHOWING = 260;

export function useDealing({ round, env, api }: Pick<StageProps<ShareConfig, ShareRound>, 'round' | 'env' | 'api'>, stage: { current: HTMLElement | null }) {
  const { shares, rest, friends, wish, hasJar } = round;
  const { paused, reveal, speed } = env;
  const { say, sayWish, ring, knock } = useVoice(api);
  /** The ref is ahead of the screen, for fast fingers. */
  const [laid, setLaid] = useState<Laid>(() => allTogether(round));
  const latest = useRef(laid);
  /** Plates that still get one from the button. */
  const [queue, setQueue] = useState<readonly number[]>([]);
  const waiting = useRef(queue);
  const [isSolved, setSolved] = useState(false);
  const [isHeard, setHeard] = useState(false);
  const [shakes, setShakes] = useState(0);
  /** The plate or the jar that somebody touched last. */
  const [touched, setTouched] = useState<Place | null>(null);
  /** How many things were missing when it was unfair the last time. Who repairs that step by step is not told again. */
  const missed = useRef(Infinity);
  const isMuted = useRef(false);
  const toldAboutJar = useRef(false);
  const isActive = !paused && !reveal && !isSolved;

  const begin = useEffectEvent(() => wish && sayWish(wish));
  useEffect(() => {
    // The wish belongs to the task, but the instruction is the same in every round.
    const timer = setTimeout(begin);
    return () => clearTimeout(timer);
  }, []);

  const put = (thing: number, to: Place) => {
    const from = placeOf(latest.current, thing);
    if (from === to) return;
    latest.current = move(latest.current, thing, to);
    setLaid(latest.current);
    setTouched(to === 'platter' ? from : to);
    // The last thing that makes it fair has a sound of its own.
    if (!reveal && isShared(latest.current, round)) return;
    if (to === 'jar') knock();
    else if (to === 'platter') ring(at(latest.current, from).length + 1, false);
    else ring(latest.current.plates[to].length);
  };

  const finish = () => {
    setSolved(true);
    api.attempt({ question: 'share', correct: true });
    for (const plate of stage.current!.querySelectorAll('.share-plate')) api.sparkle(plate);
    const words = wish ? say(S.fair) : rest > 0 ? say(S.sameAndRest, { n: shares[0], rest }) : say(S.same, { n: shares[0] });
    void heard(words, speed).then(() => setHeard(true));
  };
  /** Is it fair now? Only an empty platter is an answer, everything before is on the way. */
  const judge = () => {
    const now = latest.current;
    if (isShared(now, round)) return finish();
    if (now.platter.length > 0) {
      if (hasJar && isRestLeft(now, round) && !toldAboutJar.current) {
        toldAboutJar.current = true;
        void say(S.intoJar);
      }
      return;
    }
    const missingNow = missing(now, round);
    const isBetter = missingNow < missed.current && missed.current < Infinity;
    missed.current = missingNow;
    if (isBetter) return;
    api.attempt({ question: 'share', correct: false });
    void say(now.jar.length >= friends.length ? S.enough : S.unfair);
  };

  const give = (to: Place) => {
    if (!isActive) return;
    const thing = nextThing(latest.current);
    if (thing === undefined) return;
    put(thing, to);
    judge();
  };
  const takeBack = (from: Place) => {
    const thing = at(latest.current, from).at(-1);
    if (isActive && thing !== undefined) put(thing, 'platter');
  };
  const drop = ({ pieceId, targetId }: Pick<Drop, 'pieceId' | 'targetId'>) => {
    const to = placeOfTarget(targetId);
    put(thingOf(pieceId), to);
    if (to !== 'platter') judge();
  };

  const setWaiting = (next: readonly number[]) => {
    waiting.current = next;
    setQueue(next);
  };
  const dealOne = () => {
    if (!isActive) return;
    if (latest.current.platter.length - waiting.current.length < friends.length) {
      setShakes(shakes + 1);
      api.sfx('bump');
      return void say(S.notEnough);
    }
    setWaiting([...waiting.current, ...friends.keys()]);
  };
  const serve = useEffectEvent(() => {
    const [plate, ...others] = waiting.current;
    setWaiting(others);
    const thing = nextThing(latest.current);
    if (thing === undefined || !isActive) return;
    put(thing, plate);
    if (others.length === 0 || latest.current.platter.length === 0) judge();
  });
  useEffect(() => {
    if (queue.length === 0 || paused) return;
    const timer = setTimeout(serve, env.reducedMotion ? 0 : DEALING / speed);
    return () => clearTimeout(timer);
  }, [queue, paused, speed, env.reducedMotion]);

  /* The solution, beginning with what lies there. */
  const steps = usePace();
  const prepare = useEffectEvent(() => steps.begin(showPace(solutionFrom(latest.current, round).length, SHOWING / speed)));
  useEffect(() => {
    if (reveal) prepare();
  }, [reveal]);
  const pace = useEffectEvent(() => steps.pace());
  const show = useEffectEvent(() => {
    for (let due = steps.due(); due > 0; due--) {
      const next = nextMove(latest.current, round);
      if (next) put(next.thing, next.to);
    }
  });
  useEffect(() => {
    if (!reveal) return;
    const timer = setTimeout(show, pace());
    return () => clearTimeout(timer);
  }, [reveal, laid]);

  useEnding(isSolved, isHeard, env, api);
  return {
    laid, isActive, isSolved, touched, shakes, give, takeBack, drop, dealOne,
    isOver: isSolved || (reveal && isShared(laid, round)),
    sayWish: () => wish && !paused && sayWish(wish),
    /** A tap on a thing that lies somewhere already means the place, not the thing. On the platter the child says where it goes. */
    placeFor(pieceId: string): null | undefined {
      const place = placeOf(latest.current, thingOf(pieceId));
      if (place === 'platter') return undefined;
      give(place);
      isMuted.current = true;
      return null;
    },
    /** After such a tap the drag kit would say that the thing is back where it was. */
    announce(text: string) {
      if (!isMuted.current) api.announce(text);
      isMuted.current = false;
    },
  };
}
