import { useState } from 'react';
import { forLevel } from '@zero1/core';
import { FitText, useChoices, useEnding, usePress, type StageProps } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { Clock } from './Clock.tsx';
import { momentAt } from './day.ts';
import { DayPicture } from './DayPicture.tsx';
import { Digits } from './Digits.tsx';
import { DigitWheels } from './DigitWheels.tsx';
import type { ClockConfig } from './logic.ts';
import { Cake, Table, type Shape } from './parts.tsx';
import type { Desk } from './room.ts';
import { answerOf, type LaterRound } from './rounds.ts';
import { S } from './strings.ts';
import { Tiles, TRAYS } from './Tiles.tsx';
import { useBell } from './useBell.ts';
import { useCheck } from './useCheck.ts';
import { useGreeting, useHintWord, useVoice } from './useVoice.ts';

type Props = StageProps<ClockConfig, LaterRound>;

/** What comes next stands beside the clock or below it. */
const STORY: Shape[] = [{ ratio: 1.5, clock: 1 }, { ratio: 0.644, clock: 0.678 }];

const DESKS: Desk<'both' | 'wheels'>[] = [
  { name: 'both', direction: 'row', width: 322, height: 264, button: 50 },
  { name: 'both', direction: 'column', width: 322, height: 264, button: 50 },
  { name: 'wheels', direction: 'column', width: 322, height: 190, button: 50, aside: 118 },
];

/** Some time goes by. What time will it be then? */
export const Later = (props: Props) => (props.round.choices.length > 0 ? <Choose {...props} /> : <SetDigits {...props} />);

function Choose({ round, config, env, api }: Props) {
  const { time, add, look, choices: times } = round;
  const answer = answerOf(round);
  const level = forLevel(config.levels, env.difficulty);
  const voice = useVoice(env, api);
  const [misses, setMisses] = useState(0);
  const choices = useChoices({ env, api, ids: times.map(String), answerId: String(answer), question: 'time', onRight: () => voice.end(answer, true) });
  useEnding(choices.isSolved, voice.isHeard, env, api);
  const ask = () => voice.ask(time, add);
  useGreeting(env, ask);
  useHintWord(env, ask);
  const isOver = choices.isSolved || env.reveal;
  return (
    <Table
      env={env} desks={TRAYS[look]} shapes={STORY}
      clock={
        <div className="ck-story">
          <StoryClock {...{ round, level, env, api, isOver }} isHelped={env.hint > 0 || misses >= 2} />
          <div className="ck-next">
            <Bubble minutes={add} text={voice.writeLater(add)} onListen={ask} />
            <Goal {...{ answer, isOver }} isDay={level.day} onTouch={() => isOver && voice.sayMoment(answer)} />
          </div>
        </div>
      }
    >
      {(tray) => (
        <Tiles
          {...{ times, look, tray, choices, answer }} isDay={level.day} write={voice.write}
          onMiss={(wrong) => {
            setMisses(misses + 1);
            voice.sayThatIs(wrong);
          }}
        />
      )}
    </Table>
  );
}

function SetDigits({ round, config, env, api }: Props) {
  const { time, add } = round;
  const answer = answerOf(round);
  const level = forLevel(config.levels, env.difficulty);
  const voice = useVoice(env, api);
  // The digits begin where the story does.
  const [set, setSet] = useState(time);
  const checking = useCheck({ answer, isDay: level.day, env, api, onRight: () => voice.end(answer, true), onWrong: voice.sayThatIs });
  useEnding(checking.isSolved, voice.isHeard, env, api);
  const ask = () => voice.ask(time, add);
  useGreeting(env, ask);
  useHintWord(env, ask);
  const { isOver, help } = checking;
  const bubble = <Bubble minutes={add} text={voice.writeLater(add)} onListen={ask} />;
  return (
    <Table
      env={env} desks={DESKS} onEnter={() => checking.check(set)}
      clock={<StoryClock {...{ round, level, env, api, isOver }} isHelped={help > 0} />}
      aside={<div className="ck-aside">{bubble}</div>}
    >
      {(desk) => (
        <div className="ck-later" data-desk={desk}>
          {desk === 'both' && bubble}
          <DigitWheels isStory time={set} {...{ answer, level, checking, env, api }} onChange={setSet} />
        </div>
      )}
    </Table>
  );
}

/** It shows the time now. When the answer is found, its hands run on to the new time. */
function StoryClock({ round, level, env, api, isOver, isHelped }: Pick<Props, 'env' | 'api'> & { round: LaterRound; level: ClockConfig['levels'][1]; isOver: boolean; isHelped: boolean }) {
  const ring = useBell(env, api);
  const press = usePress<HTMLDivElement>(ring);
  const { time, add } = round;
  const now = isOver ? time + add : time;
  return (
    <Clock
      time={now} numbers={isHelped || isOver ? 'all' : level.numbers} hasRing={level.ring || isHelped || isOver} isHappy={isOver} span={isHelped || isOver ? { from: time, minutes: add } : undefined}
      ghost={env.hint > 1 && !isOver ? time + add : undefined} className="ck-running" corner={<DayPicture key={momentAt(now)} time={now} moment={momentAt(now)} />} {...press}
    />
  );
}

/** How much time goes by, as a cake and in words. */
function Bubble({ minutes, text, onListen }: { minutes: number; text: string; onListen(): void }) {
  const press = usePress<HTMLButtonElement>(onListen);
  return (
    <button type="button" className="ck-bubble" {...press}>
      <Cake minutes={minutes} />
      <FitText className="ck-bubble-text">{text}</FitText>
    </button>
  );
}

/** What comes then. The question mark waits for the answer. */
function Goal({ answer, isOver, isDay, onTouch }: { answer: number; isOver: boolean; isDay: boolean; onTouch(): void }) {
  const t = useT();
  const press = usePress<HTMLButtonElement>(onTouch);
  return (
    <div className="ck-goal" data-over={isOver || undefined}>
      <button type="button" className="ck-goal-picture" aria-label={t(S.unknown)} {...press}>
        <svg viewBox="0 0 100 104" aria-hidden><DayPicture time={answer} moment={momentAt(answer)} rim="#FFD84F" /></svg>
      </button>
      <span className="ck-goal-time" dir="ltr">{isOver ? <Digits time={answer} isDay={isDay} /> : <b>{t(S.unknown)}</b>}</span>
    </div>
  );
}
