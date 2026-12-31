// A number is looked for: the balloon flies to it, rises or sinks, and the line gets shorter.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { heard, useEnding, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { answerTo, cut, goalsFor, middleOf, type Answer, type Span } from './halves.ts';
import type { NumberRound, SecretCodeConfig } from './logic.ts';
import { S } from './strings.ts';

export interface Guessed {
  guess: number;
  answer: Answer;
}

/** Milliseconds: the balloon flies to the number, and then everybody looks where it goes. */
const FLIGHT = 700;
const LOOK = 1500;
/** The tune of each answer. */
const TUNES: Record<Answer, number[]> = { higher: [60, 64, 67, 72], lower: [67, 64, 60, 55], found: [72, 76, 79, 84] };

export function useGuess({ round, env, api }: StageProps<SecretCodeConfig, NumberRound>) {
  const { t, n, spoken } = useLocale();
  const { secret, max } = round;
  const [span, setSpan] = useState<Span>({ low: 1, high: max });
  const [tries, setTries] = useState<readonly Guessed[]>([]);
  /** The number the balloon carries. Null before the first one was chosen. */
  const [at, setAt] = useState<number | null>(null);
  const [phase, setPhase] = useState<'choose' | 'fly' | 'look' | 'found'>('choose');
  const [isTold, setTold] = useState(false);
  /** Goes up when a number was asked for that cannot be. */
  const [refusal, setRefusal] = useState(0);
  const [tip, setTip] = useState({ answered: 0, count: 0 });

  const isStill = env.paused || env.reveal;
  const isLooking = phase === 'look';
  /** Whoever knows the next number already need not look until the end. */
  const mayPlay = (phase === 'choose' || isLooking) && !isStill;
  const last = tries.at(-1);
  const isPossible = (value: number) => value >= span.low && value <= span.high;
  /** What is left after the last answer. The line shows it a moment later. */
  const left = isLooking ? cut(span, last!.guess, last!.answer) : span;
  const within = (value: number) => Math.min(left.high, Math.max(left.low, value));

  const goOn = () => {
    if (!mayPlay || !isLooking) return;
    setSpan(left);
    // The balloon stays where it is, at the end of what is left. On stones it rests at the last number.
    setAt(within(at!));
    setPhase('choose');
  };
  const move = (value: number) => {
    if (!mayPlay) return;
    goOn();
    setAt(within(value));
  };
  const refuse = () => {
    setRefusal(refusal + 1);
    api.sfx('bump');
    const values = { low: n(left.low), high: n(left.high) };
    const [say, words] = left.low === left.high ? [S.tipNumber, { n: n(left.low) }] : [S.between, values];
    api.announce(t(say, words));
    void api.say(spoken(say, words));
  };
  /** False when the number cannot be. That is no try. */
  const ask = (value: number): boolean => {
    if (!mayPlay) return true;
    goOn();
    // Somebody tapped twice.
    if (isLooking && value === last!.guess) return true;
    if (value !== within(value)) {
      refuse();
      return false;
    }
    setAt(value);
    setTip({ ...tip, count: 0 });
    api.sfx('whoosh');
    setPhase('fly');
    return true;
  };

  const land = useEffectEvent(() => {
    const answer = answerTo(at!, secret);
    const all = [...tries, { guess: at!, answer }];
    setTries(all);
    const words = t(S[answer], { n: n(at!) });
    api.announce(words);
    if (answer !== 'found') {
      void api.say(spoken(S[answer], { n: n(at!) }));
      return setPhase('look');
    }
    setPhase('found');
    api.markSolved();
    api.mascot('surprised', 1600);
    const { good, great } = goalsFor(max);
    [true, all.length <= good, all.length <= great].forEach((correct, i) => api.attempt({ question: ['found', 'good', 'great'][i]!, correct, quiet: true }));
    void heard(api.say(spoken(S.found, { n: n(secret) })), env.speed).then(() => setTold(true));
  });
  const shorten = useEffectEvent(goOn);
  useEffect(() => {
    if (isStill || phase === 'choose' || phase === 'found') return;
    const timer = setTimeout(phase === 'fly' ? land : shorten, (phase === 'fly' ? (env.reducedMotion ? 250 : FLIGHT) : LOOK) / env.speed);
    return () => clearTimeout(timer);
  }, [phase, isStill, env.reducedMotion, env.speed]);
  useEnding(phase === 'found', isTold, env, api);

  const tune = last && (phase === 'look' || phase === 'found') ? last.answer : null;
  const note = useEffectEvent((pitch: number) => api.note(pitch, { instrument: tune === 'found' ? 'marimba' : 'flute', seconds: 0.22, volume: 0.7 }));
  // Goes on where it was when somebody came back from a menu.
  const played = useRef({ tries: 0, notes: 0 });
  useEffect(() => {
    if (!tune || isStill) return;
    if (played.current.tries !== tries.length) played.current = { tries: tries.length, notes: 0 };
    const timers = TUNES[tune].slice(played.current.notes).map((pitch, i) => setTimeout(() => {
      played.current.notes++;
      note(pitch);
    }, (i * 130) / env.speed));
    return () => timers.forEach(clearTimeout);
  }, [tune, tries.length, isStill, env.speed]);

  const middle = middleOf(span);
  const advise = useEffectEvent(() => {
    const count = tip.count + 1;
    setTip({ answered: env.hint, count });
    // First the trick, then the number.
    const isTrick = count === 1 && span.low < span.high;
    const words = { n: n(middle) };
    api.announce(t(isTrick ? S.tipMiddle : S.tipNumber, words));
    void api.say(spoken(isTrick ? S.tipMiddle : S.tipNumber, words));
  });
  const wantsTip = env.hint > tip.answered && mayPlay && !isLooking;
  useEffect(() => {
    if (wantsTip) advise();
  }, [wantsTip]);

  return {
    span, tries, phase, mayPlay, refusal, isPossible, move, ask, goOn,
    at: env.reveal ? secret : at,
    /** What the balloon does. */
    answer: env.reveal ? ('found' as const) : tune,
    /** A star in the middle of the line, and later its number. */
    tip: tip.count === 0 || !mayPlay || isLooking ? null : { value: middle, isNamed: tip.count > 1 || span.low === span.high },
  };
}
export type GuessGame = ReturnType<typeof useGuess>;
