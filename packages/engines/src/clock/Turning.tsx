import { useRef, useState } from 'react';
import { forLevel } from '@zero1/core';
import { useEnding, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Clock } from './Clock.tsx';
import { DayPicture } from './DayPicture.tsx';
import { Digits, useDigits } from './Digits.tsx';
import type { ClockConfig } from './logic.ts';
import { DoneButton, Plate, Table } from './parts.tsx';
import type { Desk } from './room.ts';
import type { TurnRound } from './rounds.ts';
import { Stepper } from './Stepper.tsx';
import { S } from './strings.ts';
import { dialHour, digitsOf, HOUR, isSameDial, minuteOf, turnBetween, hourAngle, type Hand } from './times.ts';
import { useCheck } from './useCheck.ts';
import { useHands } from './useHands.ts';
import { useGreeting, useHintWord, useVoice } from './useVoice.ts';

const DESKS: Desk<'tall' | 'flat'>[] = [
  { name: 'tall', direction: 'row', width: 296, height: 224, button: 58 },
  { name: 'tall', direction: 'column', width: 296, height: 224, button: 58 },
  { name: 'flat', direction: 'column', width: 326, height: 128, button: 48 },
];

/** A time is told, and the hands have to be turned there. */
export function Turning({ round: { time: answer, start, look }, config, env, api }: StageProps<ClockConfig, TurnRound>) {
  const { t, n } = useLocale();
  const write = useDigits();
  const level = forLevel(config.levels, env.difficulty);
  const voice = useVoice(env, api);
  const clock = useRef<HTMLDivElement>(null);
  /** It goes on beyond twelve hours, so that no hand ever runs back. */
  const [time, setTime] = useState(start);
  const [isTouched, setTouched] = useState(false);
  const checking = useCheck({
    answer, isDay: false, env, api,
    onRight: () => {
      api.sparkle(clock.current);
      voice.end(answer);
    },
    onWrong: (wrong) => {
      voice.sayThatIs(wrong);
      if (!env.reducedMotion) clock.current?.animate([0, -9, 9, -6, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 480 / env.speed });
    },
  });
  const { isOver, isSolved, help, misses, wrongIn, check } = checking;
  useEnding(isSolved, voice.isHeard, env, api);
  useHintWord(env, voice.sayHands);
  // The youngest hear what the digits mean. Words are read aloud for everybody.
  useGreeting(env, () => (look === 'words' || env.difficulty === 1) && voice.say(answer));

  const isStill = isOver || env.paused;
  const turn = (next: number) => {
    setTouched(true);
    setTime(next);
  };
  const step = (by: number) => {
    api.note(by > 0 ? 84 : 80, { instrument: 'tick', volume: 0.6 });
    turn(time + by);
  };
  const hands = useHands({ time, step: level.step, isStill, speed: env.speed, isCalm: env.reducedMotion, api, onTurn: turn, onTap: () => api.sfx('tap') });
  const wrong = wrongIn(time);
  // Before the first touch one hand waves. Later only those who need help see which one.
  const calling: Hand[] = isOver || env.paused ? [] : help > 0 || (env.difficulty === 1 && !isTouched) ? wrong.slice(0, 1) : [];
  /** The shortest way for the hands to go to the answer by themselves. */
  const shown = env.reveal ? time + turnBetween(hourAngle(time), hourAngle(answer)) * 2 : time;
  const stepper = (hand: Hand, by: number) => (
    <Stepper
      tone={hand} label={t(hand === 'hour' ? S.hourHand : S.minuteHand)} isStill={isStill} max={hand === 'hour' ? 12 : HOUR - 1}
      value={hand === 'hour' ? dialHour(time) : minuteOf(time)} valueText={n(hand === 'hour' ? dialHour(time) : minuteOf(time))} onStep={(way) => step(way * by)}
    >
      <HandSign hand={hand} />
    </Stepper>
  );
  return (
    <Table
      env={env} desks={DESKS} onEnter={() => check(time)}
      clock={
        <Clock
          ref={clock} time={shown} numbers={help > 0 || isOver ? 'all' : level.numbers} hasRing={level.ring || help > 0} isHappy={isOver} isExplained={isOver} calling={calling}
          ghost={env.hint > 1 && !isOver && !isSameDial(time, answer) ? answer : undefined} corner={level.day ? <DayPicture time={answer} /> : undefined}
          className={isStill ? '' : 'ck-turnable'} {...hands}
        />
      }
    >
      {(desk) => (
        <div className="ck-turning" data-desk={desk}>
          <Plate look={look === 'words' ? 'paper' : 'glass'} label={look === 'words' ? voice.write(answer) : digitsOf(answer, level.day).map(write).join(':')} onListen={() => voice.say(answer)}>
            {look === 'words' ? voice.write(answer) : <Digits time={answer} isDay={level.day} />}
          </Plate>
          {stepper('hour', HOUR)}
          {stepper('minute', level.step)}
          <DoneButton size={desk === 'tall' ? 90 : 62} isStill={isStill} isCalling={(help > 1 || (env.difficulty === 1 && misses === 0 && isTouched)) && !isOver && wrong.length === 0} onDone={() => check(time)} />
        </div>
      )}
    </Table>
  );
}

/** Which hand these buttons turn. */
const HandSign = ({ hand }: { hand: Hand }) => (
  <svg viewBox="0 0 48 48" aria-hidden className="ck-hand-sign">
    <circle cx="24" cy="25" r="23" fill="#C9620F" /><circle cx="24" cy="24" r="23" fill="#FFC83A" /><circle cx="24" cy="24" r="18" fill="#FFF" />
    {hand === 'hour' ? <path d="M23 26 31 18M24.5 17H32V24.5" stroke="#F4525C" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" /> : <path d="M21 28 34 12" stroke="#2563EB" strokeWidth="4" strokeLinecap="round" />}
    <circle cx="22" cy="27" r="4" fill="#EE8A14" />
  </svg>
);
