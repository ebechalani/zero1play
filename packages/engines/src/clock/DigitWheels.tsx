import { useEffect, useRef } from 'react';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { momentAt } from './day.ts';
import { DayPicture } from './DayPicture.tsx';
import { useDigits } from './Digits.tsx';
import type { ClockLevel } from './logic.ts';
import { DoneButton } from './parts.tsx';
import { Stepper, type StepperProps } from './Stepper.tsx';
import { S } from './strings.ts';
import { DAY, DIAL, dialHour, HOUR, hourOf, inDay, minuteOf, type Hand } from './times.ts';
import type { useCheck } from './useCheck.ts';

export interface DigitWheelsProps {
  time: number;
  answer: number;
  level: Pick<ClockLevel, 'step' | 'day'>;
  checking: ReturnType<typeof useCheck>;
  env: StageEnv;
  api: StageApi;
  onChange(time: number): void;
  /** The sky also shows what children do at this time. */
  isStory?: boolean;
}

/** The short way around a wheel. */
const wayTo = (from: number, to: number, size: number) => (from === to ? 0 : (to - from + size) % size <= size / 2 ? 1 : -1);

/** A digital clock to set: hours, and minutes in one wheel or in two. Beside it the sky at this time. */
export function DigitWheels({ time, answer, level: { step, day }, checking, env, api, onChange, isStory }: DigitWheelsProps) {
  const { t, n } = useLocale();
  const write = useDigits();
  const { isOver, help, misses, wrongIn, check } = checking;
  const box = useRef<HTMLDivElement>(null);
  const isCalm = env.reducedMotion;
  useEffect(() => {
    if (misses > 0 && !isCalm) box.current?.animate([0, -9, 9, -6, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 480 / env.speed });
  }, [misses, isCalm, env.speed]);
  const shown = isOver ? answer : time;
  const isStill = isOver || env.paused;
  const minutes = minuteOf(shown);
  const hourTo = (hour: number) => onChange((day ? hour : (hour % 12) + (hourOf(time) >= 12 ? 12 : 0)) * HOUR + minutes);
  const minuteTo = (minute: number) => onChange(time - minutes + ((minute + HOUR) % HOUR));
  const guides = (from: number, to: number, size: number) => (help > 1 && !isOver ? wayTo(from, to, size) : 0);
  const turn = (change: () => void) => {
    api.sfx('turn');
    change();
  };
  const isWrong = (hand: Hand) => misses > 0 && !isOver && wrongIn(time).includes(hand);
  const goal = minuteOf(answer);
  const wheel = (props: Omit<StepperProps, 'isUpright' | 'isStill' | 'children' | 'valueText'>, text: string) => (
    <Stepper {...props} isUpright isStill={isStill} valueText={text}><b key={text} className="ck-digit">{text}</b></Stepper>
  );
  return (
    <div className="ck-setting">
      <div className="ck-digital" data-wheels={step >= 5 ? 2 : 3} data-right={isOver || undefined} dir="ltr" ref={box} data-wrong={isWrong('hour') ? (isWrong('minute') ? 'both' : 'hour') : isWrong('minute') ? 'minute' : undefined}>
        {wheel({
          tone: 'hour', label: t(S.hour), value: day ? hourOf(shown) : dialHour(shown), max: day ? 23 : 12, calling: guides(hourOf(time) % (day ? 24 : 12), hourOf(answer) % (day ? 24 : 12), day ? 24 : 12),
          onStep: (by) => turn(() => onChange(day ? inDay(time + by * HOUR) : inDay(Math.floor(time / DIAL) * DIAL + ((time + by * HOUR + DAY) % DIAL)))),
          onType: (hour) => turn(() => hourTo(hour)),
        }, n(day ? hourOf(shown) : dialHour(shown)))}
        <i>:</i>
        {step >= 5
          ? wheel({
              tone: 'minute', label: t(S.minute), value: minutes, max: HOUR - step, calling: guides(minutes, goal, HOUR),
              onStep: (by) => turn(() => minuteTo(minutes + by * step)),
              onType: (minute) => turn(() => minuteTo(minute - (minute % step))),
            }, write(String(minutes).padStart(2, '0')))
          : (
            <>
              {wheel({
                tone: 'minute', label: t(S.tens), value: Math.floor(minutes / 10), max: 5, calling: guides(Math.floor(minutes / 10), Math.floor(goal / 10), 6),
                onStep: (by) => turn(() => minuteTo(minutes + by * 10)),
                onType: (tens) => turn(() => minuteTo(Math.min(5, tens % 10) * 10 + (minutes % 10))),
              }, n(Math.floor(minutes / 10)))}
              {wheel({
                tone: 'minute', label: t(S.ones), value: minutes % 10, max: 9, calling: guides(minutes % 10, goal % 10, 10),
                onStep: (by) => turn(() => minuteTo(minutes - (minutes % 10) + ((minutes + by + 10) % 10))),
                onType: (ones) => turn(() => minuteTo(minutes - (minutes % 10) + (ones % 10))),
              }, n(minutes % 10))}
            </>
          )}
      </div>
      <div className="ck-side">
        {day && <svg viewBox="0 0 100 104" className="ck-sky" aria-hidden><DayPicture time={shown} moment={isStory ? momentAt(shown) : undefined} /></svg>}
        <DoneButton size={day ? 74 : 86} isStill={isStill} isCalling={help > 1 && !isOver && wrongIn(time).length === 0} onDone={() => check(time)} />
      </div>
    </div>
  );
}
