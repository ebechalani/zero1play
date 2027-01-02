import { useState, type ReactNode } from 'react';
import { FitPieces, NumberPad, NumberTile, PadStage, StageLayout, useKeys, useMarks, type PieceState, type StageApi, type StageEnv, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { CodesConfig, CodesRound } from './logic.ts';
import { ExplainedNumeral, RomanClock } from './numerals.tsx';
import { LampRow } from './Lamps.tsx';
import { Panel } from './Panel.tsx';
import { toRoman } from './roman.ts';
import { S } from './strings.ts';
import { litLamps, useSums } from './sums.ts';
import { useHintFor, useSaidEnding, useSaidHint, useSolution } from './useRound.ts';

type Round = Extract<CodesRound, { kind: 'read-number' }>;
interface Props {
  round: Round;
  env: StageEnv;
  api: StageApi;
}

/** A numeral or a row of lamps. Which number is it? */
export const ReadNumber = ({ round, env, api }: Omit<StageProps<CodesConfig>, 'round'> & { round: Round }) =>
  round.choices.length > 0 ? <ChooseNumber round={round} env={env} api={api} /> : <TypeNumber round={round} env={env} api={api} />;

function ChooseNumber({ round, env, api }: Props) {
  const { value, choices, system, look } = round;
  const { n, t } = useLocale();
  const [isSolved, setSolved] = useState(false);
  const [tried, setTried] = useState<readonly number[]>([]);
  const marks = useMarks(env.speed);
  const isOver = isSolved || env.reveal;
  useNumberEnding(round, isSolved, env, api);

  const choose = (choice: number, tile: HTMLElement) => {
    if (isOver || env.paused) return;
    api.attempt({ question: 'number', correct: choice === value });
    if (choice !== value) {
      marks.flash(String(choice), 'retry');
      setTried([...tried, choice]);
      return api.announce(t(S.notThis, { name: n(choice) }));
    }
    api.sparkle(tile);
    setSolved(true);
  };
  const decoy = choices.find((choice) => choice !== value && !tried.includes(choice));
  const stateOf = (choice: number): PieceState => {
    if (isOver) return choice === value ? 'correct' : 'disabled';
    const mark = marks.of(String(choice));
    if (mark !== 'idle' || env.hint === 0) return mark;
    return choice === value || (env.hint === 1 && choice === decoy) ? 'hint' : 'idle';
  };

  return (
    <div className="codes-area">
      <StageLayout
        env={env}
        question={{
          count: 1,
          aspect: system === 'binary' ? 1.75 : look === 'clock' ? 1 : 1.6,
          max: look === 'clock' ? 560 : 660,
          children: <NumberCard round={round} isExplained={env.hint > 0 || isOver} />,
        }}
        tray={{
          count: choices.length,
          max: 190,
          children: choices.map((choice) => <NumberTile key={choice} value={choice} state={stateOf(choice)} onPress={(tile) => choose(choice, tile)} />),
        }}
      />
    </div>
  );
}

function TypeNumber({ round, env, api }: Props) {
  const { value } = round;
  const { n, t, lang } = useLocale();
  const answer = String(value);
  const [typed, setTyped] = useState('');
  const isSolved = typed === answer;
  const isOver = isSolved || env.reveal;
  const paused = isOver || env.paused;
  const isWrong = typed.length === answer.length && !isSolved;
  useNumberEnding(round, isSolved, env, api);

  const write = (sign: string) => {
    // A number that was not right stays for a moment and leaves with the next digit. So does a wrong beginning when the key that glows is pressed.
    const next = (isWrong || (sign === glow && !answer.startsWith(typed)) ? '' : typed) + sign;
    if (paused || !/^[1-9]\d*$/.test(next)) return false;
    setTyped(next);
    if (next.length < answer.length) return;
    api.attempt({ question: 'number', correct: next === answer });
    if (next !== answer) return api.announce(t(S.notThis, { name: n(Number(next)) }));
    api.sparkle(document.querySelector('.codes-typed'));
  };
  const erase = () => setTyped(isWrong ? '' : typed.slice(0, -1));
  useKeys({ lang, paused, signs: 'digits', onSign: write, onDelete: erase });

  /** The second hint shows the next key, and only that one. */
  const glow = useHintFor(typed, env) > 1 && !isOver ? answer[answer.startsWith(typed) ? typed.length : 0] : undefined;
  return (
    <PadStage kind="numbers" pad={<NumberPad glow={glow} paused={paused} onKey={write} onDelete={erase} />}>
      <FitPieces count={1} aspect={1.7} max={660}>
        <NumberCard round={round} isExplained={env.hint > 0 || isOver}>
          <span className="codes-typed" data-wrong={isWrong || undefined} data-right={isOver || undefined}>
            {[...answer].map((digit, i) => (
              <b key={i}>{env.reveal ? n(Number(digit)) : typed[i] && n(Number(typed[i]))}</b>
            ))}
          </span>
        </NumberCard>
      </FitPieces>
    </PadStage>
  );
}

function useNumberEnding({ system, value }: Round, isSolved: boolean, env: StageEnv, api: StageApi) {
  const { n, t } = useLocale();
  const sums = useSums();
  useSaidHint(sums.ask(system, value), env, api);
  useSaidEnding(isSolved, () => api.say(String(value)), env, api);
  useSolution({ steps: 0, say: () => api.say(sums.tell(system, value)), text: t(S.shown, { name: n(value) }) }, env, api);
}

/** What is to be read. Explained, it shows what its parts are worth. */
function NumberCard({ round: { system, value, look, lamps }, isExplained, children }: { round: Round; isExplained: boolean; children?: ReactNode }) {
  const { n, t } = useLocale();
  const sum = litLamps(value).map(n).join(' + ');
  if (system === 'binary') {
    return (
      <Panel look="lamps">
        <span className="sr-only">
          {t(S.whichNumber)} {t(S.lamps)}: {sum}
        </span>
        <LampRow lamps={lamps} value={value} />
        {isExplained && (
          <span className="codes-sum" dir="ltr">
            {sum}
          </span>
        )}
        {children}
      </Panel>
    );
  }
  return (
    <Panel look={look === 'clock' ? 'clock' : 'stone'}>
      <span className="sr-only">
        {t(S.whichNumber)} {toRoman(value)}
      </span>
      {look === 'clock' ? <RomanClock hour={value} className="codes-clock" /> : <ExplainedNumeral value={value} below={look === 'sticks' ? 'sticks' : isExplained ? 'value' : null} className="codes-tablet" />}
      {children}
    </Panel>
  );
}
