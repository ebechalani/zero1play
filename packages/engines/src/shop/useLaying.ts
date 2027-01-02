// The rules of the counter: what lies on the tray, what is too much, and when it is right.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { LocalizedText } from '@zero1/core';
import { heard, showPace, useEnding, type Drop, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { LayRound } from './rounds.ts';
import { isNote, sumOf, SYSTEMS } from './money.ts';
import { S } from './strings.ts';
import { wayTo, type Laid } from './ways.ts';
import type { MoneyWords } from './words.ts';

export const TRAY = 'tray';
export const HOME = 'home';
type Thing = Laid<string>;

/** Milliseconds between two pieces when the answer is shown (at most), and until the bell asks for a touch. */
const TELLING = 520;
const REST = 4500;
/** Milliseconds to look at the shorter way to pay. */
const LOOK = 2800;

const valueOf = (things: readonly Thing[]) => sumOf(things.map(({ value }) => value));
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface LayingOptions {
  round: LayRound;
  env: StageEnv;
  api: StageApi;
  words: MoneyWords;
  /** Everything that can be laid down. */
  things: readonly Thing[];
  /** For the stars. */
  tray(): Element | null;
}

export function useLaying({ round, env, api, words, things, tray }: LayingOptions) {
  const { t, spoken } = useLocale();
  const { task, goal, hasSum, fewest, money } = round;
  const { paused, reveal, speed, hint } = env;
  /** A till never runs out. */
  const isTill = task === 'change';
  const from = isTill ? round.goods[0].price : 0;

  /** In the order in which they came. The ref is ahead of the screen, for fast fingers. */
  const [laid, setLaid] = useState<readonly Thing[]>([]);
  const latest = useRef(laid);
  const count = useRef(0);
  /** The second of two quick fingers finds the round closed, even before it is drawn again. */
  const isOver = useRef(false);
  const [isRight, setRight] = useState(false);
  const [isHeard, setHeard] = useState(false);
  /** What lay there when the bell rang last, and was not right. Then the sum is no secret any more. */
  const [checked, setChecked] = useState<readonly Thing[] | null>(null);
  const [rested, setRested] = useState<readonly Thing[] | null>(null);
  /** Grows with everything that was too much. */
  const [misses, setMisses] = useState(0);
  const isActive = !paused && !reveal && !isRight;
  const sum = valueOf(laid);
  const supply = isTill ? things : things.filter(({ id }) => !laid.some((other) => other.id === id));
  const say = (text: LocalizedText | string) => api.say(typeof text === 'string' ? text : spoken(text));

  const begin = useEffectEvent(() => {
    const start = {
      pay: () => spoken(S.price, { price: words.say(goal) }),
      change: () => `${spoken(S.price, { price: words.say(from) })} ${spoken(S.paid, { paid: words.say(from + goal) })}`,
      spend: () => `${t(S.spend)} ${t(S.have, { paid: words.say(goal) })}`,
    }[task]();
    api.announce(start);
    void api.say(task === 'spend' ? spoken(S.spend) : start);
  });
  useEffect(() => {
    // The amount belongs to the task, but the instruction is the same in every round.
    const timer = setTimeout(begin);
    return () => clearTimeout(timer);
  }, []);

  const put = (next: readonly Thing[]) => {
    latest.current = next;
    setLaid(next);
  };
  /** Clear like a bell for small coins, deeper for large ones. Notes rustle. */
  const ring = (value: number) => {
    if (task === 'spend') return;
    const place = SYSTEMS[money].values.indexOf(value);
    if (isNote(money, value)) api.sfx('flip');
    else api.note(96 - place * 2, { instrument: 'glock', seconds: 0.25, volume: 0.55 });
  };

  /* ---------- What children do ---------- */

  const finish = () => {
    isOver.current = true;
    const isFew = fewest !== null && latest.current.length <= fewest;
    api.attempt({ question: task, correct: true });
    api.sparkle(tray());
    setRight(true);
    const last = fewest === null ? S.thanks : isFew ? S.few : S.fewer;
    api.announce(t(last));
    void heard(Promise.all([say(last), wait(fewest !== null && !isFew ? LOOK / speed : 0)]), speed).then(() => setHeard(true));
  };
  const drop = ({ pieceId, targetId }: Pick<Drop, 'pieceId' | 'targetId'>): boolean | void => {
    if (isOver.current) return false;
    const lying = latest.current.find(({ id }) => id === pieceId);
    if (lying) {
      // It was only lifted a little and put back.
      if (targetId === TRAY) return;
      ring(lying.value);
      return put(latest.current.filter((thing) => thing !== lying));
    }
    const thing = things.find(({ id }) => id === pieceId);
    if (!thing || targetId !== TRAY) return;
    const now = valueOf(latest.current) + thing.value;
    if (hasSum && now > goal) {
      setMisses((before) => before + 1);
      api.attempt({ question: task, correct: false });
      void say(task === 'spend' ? S.tooDear : S.tooMuch);
      return false;
    }
    // The last one is followed by the sound of a right answer at once.
    if (!hasSum || now !== goal) ring(thing.value);
    // From a till only a copy goes to the tray.
    put([...latest.current, isTill ? { id: `${pieceId}-${count.current++}`, value: thing.value } : thing]);
    if (!hasSum) return api.announce(t(S.pieces, { n: latest.current.length }));
    api.announce(t(S.so, { sum: words.say(from + now) }));
    if (now === goal) finish();
    else void say(words.say(from + now));
  };
  const check = () => {
    if (!isActive || isOver.current) return;
    api.note(88, { instrument: 'glock', seconds: 0.8 });
    const now = valueOf(latest.current);
    if (now === goal) return finish();
    // Whoever asks twice gave only one answer, and an empty tray is none.
    if (latest.current.length > 0 && checked !== latest.current) api.attempt({ question: task, correct: false });
    setChecked(latest.current);
    setMisses((before) => before + 1);
    void say(now < goal ? S.more : S.less);
    api.announce(`${t(now < goal ? S.more : S.less)} ${t(S.so, { sum: words.say(from + now) })}`);
  };

  /* ---------- Help ---------- */

  const way = isRight ? null : wayTo(laid, supply, goal, isTill);
  const steps = way ? [...way.back, ...way.add] : [];
  // The first hint shows what comes next, and the sum where it is a secret. The second one shows everything.
  const wanted = reveal || hint === 0 ? [] : hint > 1 ? steps : steps.slice(0, 1);

  const showNext = useEffectEvent(() => {
    if (!way || steps.length === 0) return;
    const [next] = steps;
    // With the last one the sum is told, for whoever can not read it yet.
    if (steps.length === 1) void say(words.say(from + goal));
    if (way.back.includes(next)) return put(laid.filter(({ id }) => id !== next));
    const thing = things.find(({ id }) => id === next)!;
    ring(thing.value);
    put([...laid, isTill ? { id: `${next}-${count.current++}`, value: thing.value } : thing]);
  });
  /** When the answer began, how long the way was, and the time for each step. Measured from the beginning, a slow computer catches up. */
  const tour = useRef<{ begin: number; length: number; every: number } | null>(null);
  const waitFor = useEffectEvent(() => {
    const { begin, length, every } = (tour.current ??= { begin: performance.now(), length: steps.length, every: showPace(steps.length, TELLING / speed) });
    return begin + (length - steps.length + 1) * every - performance.now();
  });
  useEffect(() => {
    if (!reveal || valueOf(laid) === goal) return;
    const timer = setTimeout(showNext, waitFor());
    return () => clearTimeout(timer);
  }, [reveal, laid, goal, speed]);

  // Somebody who cannot read the bell may not know what comes next.
  useEffect(() => {
    if (hasSum || !isActive || laid.length === 0) return;
    const timer = setTimeout(() => setRested(laid), REST / speed);
    return () => clearTimeout(timer);
  }, [hasSum, isActive, laid, speed]);

  useEnding(isRight, isHeard, env, api);
  return {
    laid, supply, sum, from, isActive, isRight, wanted, misses, drop, check,
    isSecret: !hasSum && !isRight && !reveal && hint === 0 && checked !== laid,
    doesBellCall: isActive && !hasSum && checked !== laid && (rested === laid || (hint > 0 && sum === goal)),
    hasStar: isRight && fewest !== null && laid.length <= fewest,
    isLong: isRight && fewest !== null && laid.length > fewest,
  };
}
