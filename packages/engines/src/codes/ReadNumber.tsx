import { useState } from 'react';
import { Icon } from '@zero1/art';
import { NumberTile, StageLayout, Tile, useMarks, type PieceState, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { CodesConfig, CodesRound } from './logic.ts';
import { ExplainedNumeral, RomanClock } from './numerals.tsx';
import { LampRow, litLamps } from './Lamps.tsx';
import { Panel } from './Panel.tsx';
import { toRoman } from './roman.ts';
import { S } from './strings.ts';
import { useKeys, useSaidEnding, useToldSolution } from './useRound.ts';

type Props = Omit<StageProps<CodesConfig>, 'round'> & { round: Extract<CodesRound, { kind: 'read-number' }> };

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

/** A numeral or a row of lamps. Which number is it? */
export function ReadNumber({ round: { system, value, choices, look, lamps }, env, api }: Props) {
  const { t, n } = useLocale();
  const isTyped = choices.length === 0;
  const answer = String(value);
  const [typed, setTyped] = useState('');
  const [isSolved, setSolved] = useState(false);
  const [tried, setTried] = useState<readonly number[]>([]);
  const marks = useMarks(env.speed);
  const isOver = isSolved || env.reveal;
  const isBinary = system === 'binary';

  useSaidEnding(isSolved, () => api.say(n(value)), env, api);
  useToldSolution(env.reveal, t(S.shown, { name: n(value) }), api);

  const answered = (given: number, element: Element | null) => {
    const correct = given === value;
    api.attempt({ question: 'number', correct });
    if (!correct) {
      marks.flash(String(given), 'retry');
      setTried([...tried, given]);
      return api.announce(t(S.notThis, { name: n(given) }));
    }
    api.sparkle(element);
    setSolved(true);
  };
  const type = (digit: number, tile: Element | null) => {
    // A number that was not right stays for a moment and leaves with the next digit.
    const before = typed.length === answer.length ? '' : typed;
    if (isOver || env.paused || (before === '' && digit === 0)) return;
    const next = before + digit;
    setTyped(next);
    api.sfx('tap');
    if (next.length === answer.length) answered(Number(next), tile);
  };
  const erase = () => !isOver && !env.paused && setTyped(typed.length === answer.length ? '' : typed.slice(0, -1));
  useKeys(isTyped && !isOver && !env.paused, ({ key }) => {
    const digit = /^\d$/.test(key) ? Number(key) : '٠١٢٣٤٥٦٧٨٩'.indexOf(key);
    if (digit >= 0 && key.length === 1) type(digit, document.querySelector('.codes-typed'));
    else if (key === 'Backspace') erase();
    else return false;
    return true;
  });

  const decoy = choices.find((choice) => choice !== value && !tried.includes(choice));
  const stateOf = (choice: number): PieceState => {
    if (isOver) return choice === value ? 'correct' : 'disabled';
    const mark = marks.of(String(choice));
    if (mark !== 'idle' || env.hint === 0) return mark;
    return choice === value || (env.hint === 1 && choice === decoy) ? 'hint' : 'idle';
  };
  /** The key that comes next, once two hints were asked for. */
  const isRightSoFar = answer.startsWith(typed) && typed.length < answer.length;
  const nextDigit = env.hint > 1 && !isOver ? Number(answer[isRightSoFar ? typed.length : 0]) : undefined;

  const isExplained = env.hint > 0 || isOver;
  const wrong = typed.length === answer.length && typed !== answer;
  const answerBox = (
    <span className="codes-typed" data-wrong={wrong || undefined} data-right={isOver || undefined}>
      {[...answer].map((digit, i) => (
        <b key={i}>{env.reveal ? n(Number(digit)) : typed[i] && n(Number(typed[i]))}</b>
      ))}
    </span>
  );

  return (
    // Keys for digits stand in the same order in every language.
    <div className="codes-area" dir={isTyped ? 'ltr' : undefined}>
      <StageLayout
        env={env}
        question={{
          count: 1,
          aspect: isBinary ? (isTyped ? 1.7 : 1.75) : look === 'clock' ? 1 : isTyped ? 1.8 : 1.6,
          max: look === 'clock' ? 560 : 660,
          children: (
            <Panel look={isBinary ? 'lamps' : look === 'clock' ? 'clock' : 'stone'}>
              <span className="sr-only">
                {t(S.whichNumber)} {isBinary ? t(S.lamps) + ': ' + litLamps(value).map(n).join(' + ') : toRoman(value)}
              </span>
              {isBinary ? (
                <LampRow lamps={lamps} value={value} />
              ) : look === 'clock' ? (
                <RomanClock hour={value} className="codes-clock" />
              ) : (
                <ExplainedNumeral value={value} below={look === 'sticks' ? 'sticks' : isExplained ? 'value' : null} className="codes-tablet" />
              )}
              {isBinary && isExplained && (
                <span className="codes-sum" dir="ltr">
                  {litLamps(value).map(n).join(' + ')}
                </span>
              )}
              {isTyped && answerBox}
            </Panel>
          ),
        }}
        tray={
          isTyped
            ? {
                count: 11,
                // The question is more important than big keys.
                max: 84,
                children: [
                  ...DIGITS.map((digit) => (
                    <NumberTile key={digit} value={digit} state={isOver ? 'disabled' : digit === nextDigit ? 'hint' : 'idle'} onPress={(tile) => type(digit, tile)} />
                  )),
                  <Tile key="erase" label={t(S.erase)} paint="coral" state={isOver ? 'disabled' : 'idle'} onPress={erase}>
                    <Icon name="undo" />
                  </Tile>,
                ],
              }
            : {
                count: choices.length,
                max: 190,
                children: choices.map((choice) => <NumberTile key={choice} value={choice} state={stateOf(choice)} onPress={(tile) => !isOver && !env.paused && answered(choice, tile)} />),
              }
        }
      />
    </div>
  );
}
