import { useRef, useState, type PointerEvent } from 'react';
import { heard, UNKNOWN, useEnding, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { AnswerStage } from './AnswerStage.tsx';
import { flagStyle, turns } from './flag.ts';
import { FlagToy } from './FlagToy.tsx';
import { around, lengthOf, marksOf, showsNumber } from './line.ts';
import type { NumberLineConfig, ReadRound } from './logic.ts';
import { RulerBox } from './RulerBox.tsx';
import { RulerToy, Tags, type TagsProps } from './RulerToy.tsx';
import { pushFor, shapeOf, valueAt, xOf } from './shape.ts';
import { S } from './strings.ts';
import { noteAt } from './tune.ts';
import { useAnswer } from './useAnswer.ts';
import { useNumbers } from './useNumbers.ts';

/** A flag stands on the ruler. Which number is it? */
export function Read({ round, env, api }: StageProps<NumberLineConfig, ReadRound>) {
  const { line, value, choices, answer: kind } = round;
  const { t, n } = useLocale();
  const { write, spell } = useNumbers(line.per);
  const [isFound, setFound] = useState(false);
  const [isHeard, setHeard] = useState(false);
  useEnding(isFound, isHeard, env, api);
  const answer = isFound ? null : value;
  const isShown = isFound || env.reveal;
  const isRead = (mark: number) => showsNumber({ ...round, mode: 'read' }, mark);

  const box = useRef<HTMLDivElement>(null);
  const flag = useRef<HTMLDivElement>(null);
  const size = useStageSize(box);
  const letters = Math.max(write(line.from).length, write(line.to).length, line.per === 10 && line.written % 10 !== 0 ? 3 : 1);
  const shape = size.width > 0 ? shapeOf(size, { line, minGap: 14, letters, apart: line.written / line.step }) : null;

  const answering = useAnswer({
    env, answer, per: line.per,
    onAnswer: (given) => {
      const correct = given === value;
      api.attempt({ question: 'read', correct });
      if (!correct) return false;
      setFound(true);
      api.sparkle(flag.current);
      void heard(api.say(write(value)), env.speed).then(() => setHeard(true));
      return true;
    },
  });

  /** The ruler sounds like a xylophone, and says the numbers that are written on it. */
  const touch = ({ clientX }: PointerEvent<HTMLDivElement>) => {
    if (!shape || env.paused || env.reveal) return;
    const x = clientX - box.current!.getBoundingClientRect().left + push;
    const mark = valueAt(shape, line, x, false);
    api.note(noteAt((mark - line.from) / lengthOf(line)), { instrument: 'xylophone', seconds: 0.5 });
    if (mark === value && !env.reducedMotion) flag.current?.animate([{ transform: 'none' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(5deg)' }, { transform: 'none' }], { duration: 520 / env.speed });
    else if (!isFound && isRead(mark)) void api.say(write(mark));
  };

  const push = shape ? pushFor(shape, size.width, xOf(shape, line, value)) : 0;
  const tags: TagsProps['tags'] = [
    ...(answering.help > 0 || env.reveal ? around(line, value).map((mark) => ({ value: mark, look: 'near' as const })) : []),
    ...(isShown ? [{ value, look: 'right' as const }] : []),
  ];
  const below = marksOf(line).filter((mark) => mark < value && isRead(mark)).at(-1)!;
  const place = isShown || isRead(value) ? t(S.flagOn, { n: write(value) }) : t(S.flagAfter, { count: n((value - below) / line.step), n: write(below) });
  const look = isShown ? 'right' : answering.refused !== null ? 'refused' : 'asked';
  const text = isShown ? write(value) : answering.refused !== null ? write(answering.refused) : answering.typed ? spell(answering.typed) : t(UNKNOWN);
  const x = shape ? xOf(shape, line, value) : 0;
  return (
    <AnswerStage env={env} kind={kind} answering={answering} answer={answer} values={choices} used={isFound ? [value] : []} per={line.per}>
      <RulerBox ref={box} env={env} shape={shape} push={push} width={size.width} friend={(value - line.from) * 2 > lengthOf(line) ? 'start' : 'end'} mood={isShown ? 'happy' : 'idle'} role="img" aria-label={`${t(S.ruler, { from: write(line.from), to: write(line.to) })}. ${place}`} onPointerDown={touch}>
        {shape && (
          <>
            <div className="nl-ruler-place" style={{ top: shape.top }}>
              <RulerToy line={line} shape={shape} write={write} shows={isRead} hasMark={() => true} lit={value} />
            </div>
            <Tags line={line} shape={shape} tags={tags} write={write} />
            <div className="nl-flag" data-look={look} style={flagStyle(shape.flag, x, shape.top)}>
              <div ref={flag} className="nl-flag-body">
                <FlagToy text={text} look={look} isTurned={turns(x - push, shape.flag, size.width)} />
              </div>
            </div>
          </>
        )}
      </RulerBox>
    </AnswerStage>
  );
}
