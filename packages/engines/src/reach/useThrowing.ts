// What happens at the target: arrows fly, come back, and add up.
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { createRng } from '@zero1/core';
import { showPace, useEnding, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { spotIn, type Shot } from './board.ts';
import { arrowToTakeBack, finish, keyOf, stepsToShow, totalOf, type TargetRound } from './rings.ts';
import { S } from './strings.ts';

/** Milliseconds: until the sum is looked at, until the next arrow flies by itself, and until everybody has seen the end. */
const LANDING = 450;
const PAUSE = 900;
const LOOK = 1400;
const NOTE = 5000;

export function useThrowing(round: TargetRound, env: StageEnv, api: StageApi) {
  const { rings, arrows, goal, way, seed } = round;
  const { t, n, spoken } = useLocale();
  const [shots, setShots] = useState<Shot[]>([]);
  const [found, setFound] = useState<Shot[][]>([]);
  /** The sum of the arrows was looked at, and it is not the right one. */
  const [isOff, setOff] = useState(false);
  const [isSolved, setSolved] = useState(false);
  const [isHeard, setHeard] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [nudge, setNudge] = useState(0);
  useEnding(isSolved, isHeard, env, api);

  const values = useMemo(() => shots.map(({ ring }) => rings[ring]), [shots, rings]);
  const known = useMemo(() => found.map((shots) => keyOf(shots.map(({ ring }) => rings[ring]))), [found, rings]);
  const wanted = way === 'two' ? 2 : 1;
  const isDone = isSolved || found.length === wanted;
  const isEmpty = shots.length === arrows;
  const mayPlay = !env.paused && !env.reveal && !isDone;
  const total = totalOf(values);
  const isAsking = way === 'add' && isEmpty;

  /** What helps now: the next ring, or the arrow that has to come back. */
  const advice = useMemo(() => {
    if (goal === null || isDone) return null;
    const next = finish(values, round, known);
    return next && next.length > 0 ? { ring: rings.indexOf(next[0]) } : next ? null : { back: arrowToTakeBack(values, round, known) };
  }, [goal, isDone, values, round, known, rings]);

  const tell = (words: string, aloud: string) => {
    setNote(words);
    api.announce(words);
    void api.say(aloud);
  };
  // A note lies over the arrows that wait. While none is left it can stay.
  useEffect(() => {
    if (note === null || isEmpty || env.paused) return;
    const timer = setTimeout(() => setNote(null), NOTE / env.speed);
    return () => clearTimeout(timer);
  }, [note, isEmpty, env.paused, env.speed]);
  const fly = (shot: Shot) => {
    setNote(null);
    setShots([...shots, shot]);
    api.sfx('whoosh');
    // Higher for the middle, deeper for the edge.
    api.note(76 - shot.ring * 4, { instrument: 'marimba' });
    api.announce(t(S.hit, { n: n(rings[shot.ring]), left: n(arrows - shots.length - 1) }));
  };

  /* ---------- What the child does ---------- */

  const shoot = (shot: Shot) => {
    if (!mayPlay) return;
    // No arrow is left: the ones on the target can come back.
    if (isEmpty) {
      setNudge(nudge + 1);
      return api.sfx('bump');
    }
    fly(shot);
  };
  const takeBack = (index: number) => {
    if (!mayPlay || index < 0 || index >= shots.length) return;
    setNote(null);
    setOff(false);
    api.sfx('flip');
    setShots(shots.filter((_, i) => i !== index));
  };
  const goToStart = () => {
    if (!mayPlay) return;
    setNote(null);
    setOff(false);
    api.sfx('whoosh');
    setShots([]);
  };
  const solve = () => setSolved(true);

  /* ---------- What happens by itself ---------- */

  const look = useEffectEvent(() => {
    if (goal === null) return;
    if (total !== goal) {
      setOff(true);
      api.attempt({ question: `way-${found.length + 1}`, correct: false });
      const values = { n: n(total), m: n(Math.abs(goal - total)) };
      const words = total < goal ? S.tooFew : S.tooMany;
      return tell(t(words, values), spoken(words, values));
    }
    if (known.includes(keyOf(values))) {
      setOff(true);
      api.sfx('bump');
      return tell(t(S.sameWay), spoken(S.sameWay));
    }
    api.attempt({ question: `way-${found.length + 1}`, correct: true });
    setFound([...found, shots]);
    if (found.length + 1 === wanted) return solve();
    setShots([]);
    tell(t(S.another), spoken(S.another));
  });
  useEffect(() => {
    if (!isEmpty || isOff || isDone || env.paused || env.reveal) return;
    const timer = setTimeout(() => look(), LANDING / env.speed);
    return () => clearTimeout(timer);
  }, [isEmpty, isOff, isDone, env.paused, env.reveal, env.speed]);

  /** Also two long ways are over before the player goes on. */
  const steps = useRef<number | null>(null);
  if (env.reveal) steps.current ??= stepsToShow(values, round, known);
  const pace = showPace(steps.current ?? 1, PAUSE / env.speed);
  const show = useEffectEvent(() => {
    setNote(null);
    if (goal === null) {
      const rng = createRng(seed + shots.length);
      return isEmpty ? undefined : fly(spotIn(rng.int(0, rings.length - 1), rings.length, shots.length));
    }
    if (isEmpty && total === goal && !known.includes(keyOf(values))) {
      setFound([...found, shots]);
      return found.length + 1 < wanted ? setShots([]) : undefined;
    }
    if (advice?.back !== undefined) return setShots(shots.filter((_, i) => i !== advice.back));
    if (advice?.ring !== undefined) fly(spotIn(advice.ring, rings.length, shots.length));
  });
  useEffect(() => {
    if (!env.reveal || isDone) return;
    const timer = setTimeout(() => show(), pace);
    return () => clearTimeout(timer);
  }, [env.reveal, pace, isDone, shots, found]);

  useEffect(() => {
    if (!isSolved || env.paused) return;
    const timer = setTimeout(() => setHeard(true), LOOK / env.speed);
    return () => clearTimeout(timer);
  }, [isSolved, env.paused, env.speed]);

  const helps = useEffectEvent(() => {
    if (goal === null && !isEmpty) tell(t(S.throwAll), spoken(S.throwAll));
    if (goal !== null && !isDone && !isEmpty) tell(t(S.missing, { n: n(Math.max(0, goal - total)) }), spoken(S.missing, { n: n(Math.max(0, goal - total)) }));
  });
  useEffect(() => {
    if (env.hint > 0 && !env.reveal) helps();
  }, [env.hint, env.reveal]);

  return {
    shots, found, values, total, note, nudge, isOff, isDone, isEmpty, isAsking, mayPlay,
    /** The first hint says how much is missing, the second one shows where. An arrow that has to come back is shown at once. Where everything is right, the middle invites. */
    hintedRing: goal === null ? (env.hint > 0 && !isEmpty && !env.reveal ? 0 : null) : env.hint > 1 && advice?.ring !== undefined && !isEmpty ? advice.ring : null,
    hintedShot: advice?.back !== undefined && (env.hint > 0 || isOff) ? advice.back : null,
    shoot, takeBack, goToStart, solve,
  };
}
