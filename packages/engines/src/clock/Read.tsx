import { useState } from 'react';
import { forLevel } from '@zero1/core';
import { useChoices, useEnding, usePress, type StageProps } from '@zero1/engine-sdk';
import { Clock, type ClockProps } from './Clock.tsx';
import { DayPicture } from './DayPicture.tsx';
import { DigitWheels } from './DigitWheels.tsx';
import type { ClockConfig } from './logic.ts';
import { Table } from './parts.tsx';
import type { Desk } from './room.ts';
import type { ReadRound } from './rounds.ts';
import { Tiles, TRAYS } from './Tiles.tsx';
import { useBell } from './useBell.ts';
import { useCheck } from './useCheck.ts';
import { useHintWord, useVoice } from './useVoice.ts';

type Props = StageProps<ClockConfig, ReadRound>;

const DESKS: Desk<'wheels'>[] = [
  { name: 'wheels', direction: 'row', width: 322, height: 190, button: 50 },
  { name: 'wheels', direction: 'column', width: 322, height: 190, button: 50 },
];
/** The wheels start at noon, from where no hour is far. */
const NOON = 720;

/** The hands stand still. What time is it? */
export const Read = (props: Props) => (props.round.choices.length > 0 ? <Choose {...props} /> : <SetDigits {...props} />);

function Choose({ round: { time, look, choices: times }, config, env, api }: Props) {
  const level = forLevel(config.levels, env.difficulty);
  const voice = useVoice(env, api);
  const [misses, setMisses] = useState(0);
  const choices = useChoices({ env, api, ids: times.map(String), answerId: String(time), question: 'time', onRight: () => voice.end(time) });
  useEnding(choices.isSolved, voice.isHeard, env, api);
  useHintWord(env, voice.sayHands);
  const isOver = choices.isSolved || env.reveal;
  return (
    <Table env={env} desks={TRAYS[look]} clock={<ShownClock {...{ time, env, api, level }} isHappy={isOver} isExplained={env.hint > 0 || misses >= 2 || isOver} />}>
      {(tray) => (
        <Tiles
          {...{ times, look, tray, choices }} isDay={level.day} write={voice.write} answer={time}
          onMiss={(wrong) => {
            setMisses(misses + 1);
            voice.sayThatIs(wrong);
          }}
        />
      )}
    </Table>
  );
}

function SetDigits({ round: { time }, config, env, api }: Props) {
  const level = forLevel(config.levels, env.difficulty);
  const voice = useVoice(env, api);
  const [set, setSet] = useState(NOON);
  const checking = useCheck({ answer: time, isDay: level.day, env, api, onRight: () => voice.end(time), onWrong: voice.sayThatIs });
  useEnding(checking.isSolved, voice.isHeard, env, api);
  useHintWord(env, voice.sayHands);
  const { isOver, help } = checking;
  return (
    <Table env={env} desks={DESKS} onEnter={() => checking.check(set)} clock={<ShownClock {...{ time, env, api, level }} isHappy={isOver} isExplained={help > 0 || isOver} />}>
      {() => <DigitWheels time={set} answer={time} {...{ level, checking, env, api }} onChange={setSet} />}
    </Table>
  );
}

/** A clock to read. Whoever touches it hears its bells. */
function ShownClock({ level, env, api, time, ...rest }: Pick<ClockProps, 'time' | 'isHappy' | 'isExplained'> & Pick<Props, 'env' | 'api'> & { level: ClockConfig['levels'][1] }) {
  const ring = useBell(env, api);
  const press = usePress<HTMLDivElement>(ring);
  return <Clock time={time} numbers={rest.isExplained ? 'all' : level.numbers} hasRing={level.ring} corner={level.day ? <DayPicture time={time} /> : undefined} {...rest} {...press} />;
}
