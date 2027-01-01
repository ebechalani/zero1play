// The rules of the stage: what lies on the pans, when it is in balance, and what helps.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { LocalizedText } from '@zero1/core';
import { heard, showPace, useEnding, type Drop, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { useNumberVoice } from '../counting/counting.ts';
import { allHome, pans, wayToBalance, type Place, type Places } from './balance.ts';
import type { ScalesRound } from './rounds.ts';
import { S } from './strings.ts';
import { LARGE } from './units.ts';
import type { WeightWords } from './words.ts';

/** Milliseconds between two pieces when the answer is shown, at most. */
const TELLING = 620;
/** After the last piece the beam swings out for so many steps, and only then the label follows. */
const SWINGING = 2;

export const pieceId = (index: number) => `w${index}`;
const indexOf = (id: string) => Number(id.slice(1));

interface ScalesOptions {
  round: ScalesRound;
  env: StageEnv;
  api: StageApi;
  words: WeightWords;
  /** The name of a thing or of a weight, as it is said. */
  nameOf(index: number): string;
  /** For the stars. */
  dial(): Element | null;
}

export function useScales({ round, env, api, words, nameOf, dial }: ScalesOptions) {
  const { t, listOf, spoken } = useLocale();
  const { mode, supply, both, hasSums, labels, unit, facts } = round;
  const { paused, reveal, speed, hint } = env;
  const { say: sayNumber } = useNumberVoice(api, env.held);

  /** The ref is ahead of the screen, for fast fingers. */
  const [places, setPlaces] = useState<Places>(() => allHome(round));
  const latest = useRef(places);
  /** The second of two quick fingers finds the round closed, even before it is drawn again. */
  const isOver = useRef(false);
  const [isBalanced, setBalanced] = useState(false);
  const [isAsking, setAsking] = useState(false);
  const [isLabelled, setLabelled] = useState(false);
  const [isHeard, setHeard] = useState(false);
  const now = pans(round, places);
  /** Positive when the right side is heavier. */
  const difference = now.right - now.left;
  const isActive = !paused && !reveal && !isBalanced;
  const hasLabels = labels.length > 0;
  const say = (text: LocalizedText) => api.say(spoken(text));

  const tell = (places: Places) => {
    const { left, right } = pans(round, places);
    const on = (side: Place) => listOf(supply.flatMap((_, i) => (places[i] === side ? nameOf(i) : []))) || t(S.empty);
    // What the parcel weighs is what has to be found out.
    const first = mode === 'numbers' ? [words.say(left)] : [];
    const second = mode === 'numbers' || hasSums ? words.say(right) : on('right');
    api.announce(t(S.state, { left: first[0] ?? '…', right: right === 0 ? t(S.empty) : second, heavier: t(left > right ? S.leftHeavier : left < right ? S.rightHeavier : S.balanced) }));
  };

  /** Heavy weights sound deep. Things are counted upwards. */
  const ring = (index: number, isAdded: boolean) => {
    const { value } = supply[index];
    const heaviest = Math.max(...supply.map(({ value }) => value));
    const pitch = mode === 'things' ? 64 + latest.current.filter((place) => place !== 'home').length * 2 : 79 - Math.round(24 * Math.sqrt(value / heaviest));
    api.note(isAdded ? pitch : pitch - 5, { instrument: mode === 'things' ? 'marimba' : 'vibes', seconds: 0.5, volume: isAdded ? 0.8 : 0.4 });
  };
  const put = (index: number, to: Place) => {
    latest.current = latest.current.map((place, i) => (i === index ? to : place));
    setPlaces(latest.current);
  };

  const finish = () => {
    isOver.current = true;
    setBalanced(true);
    // With a label to choose there is one more thing to find out, and that is where the praise comes.
    api.attempt({ question: 'balance', correct: true, quiet: hasLabels });
    api.sparkle(dial());
    if (hasLabels) {
      api.sfx('collect');
      void heard(say(S.howHeavy), speed).then(() => setAsking(true));
    } else void heard(say(S.balanced), speed).then(() => setHeard(true));
  };

  const drop = ({ pieceId, targetId }: Pick<Drop, 'pieceId' | 'targetId'>): boolean | void => {
    if (isOver.current) return false;
    const index = indexOf(pieceId);
    const [from, to] = [latest.current[index], targetId as Place];
    // It was only lifted a little and put back.
    if (from === to) return;
    put(index, to);
    const { left, right } = pans(round, latest.current);
    tell(latest.current);
    // The balance has a sound of its own.
    if (left === right) return finish();
    ring(index, to !== 'home');
    // A parcel is weighed by trying, so nothing is a mistake there. Otherwise a second thought counts, but nobody is told off.
    const isMistake = mode !== 'weigh' && (both ? to === 'home' : to === 'right' && right > left);
    if (isMistake) api.attempt({ question: 'balance', correct: false, quiet: true });
    if (!both && to === 'right' && right > left) return void say(S.tooHeavy);
    if (mode === 'things') return facts.length === 0 && right > 0 ? sayNumber(latest.current.filter((place) => place === 'right').length) : undefined;
    if (hasSums && right > 0) sayNumber(unit === 'plain' ? right : right % LARGE[unit] === 0 ? right / LARGE[unit] : right);
  };

  /* ---------- Help ---------- */

  const way = isBalanced ? [] : (wayToBalance(round, places) ?? []);
  const wanted = !reveal && hint > 1 ? way[0] : undefined;

  /** When the answer began, and the time for each step. Measured from the beginning, a slow computer catches up. */
  const tour = useRef<{ begin: number; length: number; every: number } | null>(null);
  /** Until the step after which so many pieces are left. */
  const waitFor = useEffectEvent((left: number) => {
    const { begin, length, every } = (tour.current ??= { begin: performance.now(), length: way.length, every: showPace(way.length + SWINGING, TELLING / speed) });
    return begin + (length - left) * every - performance.now();
  });
  const showNext = useEffectEvent(() => {
    const [next] = way;
    if (!next) return;
    put(next.index, next.to);
    ring(next.index, next.to !== 'home');
  });
  useEffect(() => {
    if (!reveal || difference === 0) return;
    const timer = setTimeout(showNext, waitFor(way.length - 1));
    return () => clearTimeout(timer);
  }, [reveal, places, difference, speed, way.length]);
  const tellAll = useEffectEvent(() => {
    setAsking(true);
    // Whoever can not read yet hears it.
    void (hasLabels ? api.say(spoken(S.parcelIs, { weight: words.say(now.left) })) : say(S.balanced));
  });
  // The label follows when the beam has come to rest.
  useEffect(() => {
    if (!reveal || difference !== 0) return;
    const timer = setTimeout(tellAll, waitFor(-SWINGING));
    return () => clearTimeout(timer);
  }, [reveal, difference, speed]);

  const explain = useEffectEvent(() => {
    if (difference !== 0 && isActive) void say(difference < 0 ? S.missing : S.tooMuch);
  });
  useEffect(() => {
    if (hint === 1) explain();
  }, [hint]);

  useEnding(isBalanced && (!hasLabels || isLabelled), isHeard, env, api);
  return {
    places, now, difference, isActive, isBalanced, drop, wanted,
    /** Shows by how much one side is heavier. */
    showsGap: hint > 0 && !reveal && difference !== 0,
    showsSums: hasSums || hint > 0 || reveal,
    asksForLabel: hasLabels && isAsking,
    isLabelled: isLabelled || (reveal && isAsking),
    /** Hints that were asked for while the scales were still swinging do not tell what the label says. */
    onLabel() {
      setLabelled(true);
      const weight = words.say(now.left);
      api.announce(t(S.parcelIs, { weight }));
      void heard(api.say(spoken(S.parcelIs, { weight })), speed).then(() => setHeard(true));
    },
  };
}
