// The rules of the theatre: three lamps, and the chameleon that stands in their light.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { LocalizedText } from '@zero1/core';
import { heard, showPace, useEnding, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { adviseLamp } from './advice.ts';
import { distance } from './color.ts';
import type { Mood } from './Friend.tsx';
import { nameOf } from './names.ts';
import type { LightRound } from './rounds.ts';
import { addLights, LAMPS, type Lamp, type Lights } from './spots.ts';
import { COLORS, MORE, S } from './strings.ts';

/** From here on the chameleon is full of hope. */
const NEAR = 7;
/** Milliseconds between two lamps when the answer is shown. */
const PACE = 900;
const PITCH: Record<Lamp, number> = { red: 60, green: 64, blue: 67 };
const HINTS = {
  red: { more: MORE.moreRedLight, less: MORE.lessRedLight },
  green: { more: MORE.moreGreenLight, less: MORE.lessGreenLight },
  blue: { more: MORE.moreBlueLight, less: MORE.lessBlueLight },
};
const OFF: Lights = [0, 0, 0];

export function useLights({ round, env, api, friend }: { round: LightRound; env: StageEnv; api: StageApi; friend(): Element | null }) {
  const { t, spoken } = useLocale();
  const { paused, reveal, hint, speed } = env;
  const { steps, wanted, tolerance } = round;
  const goal = addLights(wanted, steps);

  const latest = useRef<Lights>(OFF);
  const [lights, setLights] = useState<Lights>(OFF);
  const [isSolved, setSolved] = useState(false);
  const [isHeard, setHeard] = useState(false);
  const [verdict, setVerdict] = useState<{ text: LocalizedText | null; mood: Mood }>({ text: null, mood: 'curious' });
  const isActive = !paused && !reveal && !isSolved;

  const show = (lamp: number, step: number) => {
    latest.current = latest.current.map((old, i) => (i === lamp ? step : old));
    setLights(latest.current);
  };
  const lessonOf = (): string => {
    const [uses, isPlain] = [latest.current.map((step) => (step > 0 ? 1 : 0)).join(''), latest.current.every((step) => step === 0 || step === steps)];
    const lesson = { '110': S.yellowLight, '011': S.turquoiseLight, '101': S.pinkLight, '111': S.whiteLight }[uses];
    return lesson && isPlain ? spoken(lesson) : spoken(S.made, { color: spoken(COLORS[nameOf(goal)]) });
  };

  const set = (lamp: number, step: number) => {
    const old = latest.current[lamp];
    if (!isActive || step === old || step < 0 || step > steps) return;
    const before = distance(addLights(latest.current, steps), goal);
    show(lamp, step);
    api.note(PITCH[LAMPS[lamp]] + step * 12 / steps, { instrument: 'glasspad', seconds: 0.5, volume: step > 0 ? 0.8 : 0.35 });
    // Away from what is needed: a second thought is welcome, but it was not right the first time.
    if (Math.abs(step - wanted[lamp]) > Math.abs(old - wanted[lamp])) api.attempt({ question: LAMPS[lamp], correct: false, quiet: true });
    const color = addLights(latest.current, steps);
    const far = distance(color, goal);
    if (far < tolerance) {
      setSolved(true);
      setVerdict({ text: S.same, mood: 'delighted' });
      LAMPS.forEach((question, i) => api.attempt({ question, correct: true, quiet: i > 0 }));
      api.sparkle(friend());
      api.announce(t(S.mixture, { color: t(COLORS[nameOf(color)]), close: t(S.same) }));
      return void heard(api.say(lessonOf()), speed).then(() => setHeard(true));
    }
    const isDark = latest.current.every((step) => step === 0);
    const text = isDark ? null : far < tolerance + NEAR ? S.near : far < before ? S.closer : null;
    setVerdict({ text, mood: isDark ? 'curious' : text ? 'hopeful' : 'puzzled' });
    api.announce(t(S.mixture, { color: t(COLORS[nameOf(color)]), close: text ? t(text) : '' }));
  };

  /* ---------- Help ---------- */

  const advice = hint > 0 && !reveal && !isSolved ? adviseLamp(wanted, lights) : null;
  const explain = useEffectEvent(() => {
    if (advice) void api.say(spoken(HINTS[LAMPS[advice.index]][advice.way]));
  });
  useEffect(() => {
    if (hint > 0) explain();
  }, [hint]);

  const showStep = useEffectEvent((step: number) => {
    if (step === 0) LAMPS.forEach((_, lamp) => show(lamp, 0));
    else show(step - 1, wanted[step - 1]);
    setVerdict(step === LAMPS.length ? { text: S.same, mood: 'delighted' } : { text: null, mood: 'curious' });
  });
  useEffect(() => {
    if (!reveal) return;
    const pace = showPace(LAMPS.length + 2, PACE) / Math.max(1, speed);
    const timers = [0, 1, 2, 3].map((step) => setTimeout(() => showStep(step), step * pace));
    return () => timers.forEach(clearTimeout);
  }, [reveal, speed]);

  useEnding(isSolved, isHeard, env, api);
  return { lights, set, isActive, isSolved, verdict, advice, /** What two hints show: the right step of every lamp. */ marks: (hint > 1 || reveal) && !isSolved ? wanted : null };
}
