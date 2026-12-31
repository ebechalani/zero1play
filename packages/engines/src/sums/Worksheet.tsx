import type { CSSProperties, ReactNode } from 'react';
import { forLevel } from '@zero1/core';
import { AnswerBox, Picture, WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { HatRound } from './hat.ts';
import { HatBefore, HatBehind, Star } from './HatToy.tsx';
import type { RocketRound, SumsConfig, SumsRound } from './logic.ts';
import { paperHat, paperSums, paperTen } from './paper.ts';
import './paper.css';
import { Hull } from './RocketToy.tsx';
import { PAPER } from './strings.ts';
import { SIGN } from './sums.ts';
import { isTen, type TenRound } from './ten.ts';

/** Sheets with twenty or thirty sums. */
export function Worksheet({ config, rounds, env, answers }: WorksheetProps<SumsConfig, SumsRound>) {
  const { t, n } = useLocale();
  const level = forLevel(config.levels, env.difficulty);
  if (rounds.length === 0) return null;

  if (rounds[0].mode === 'rocket') {
    const flights = rounds as RocketRound[];
    return flights.map((round, page) => (
      <WorksheetPage key={page} instruction={t(PAPER.rocket)} page={page + 1} pages={flights.length}>
        <div className="sm-paper-flight">
          <ol className="sm-paper" data-columns={3} dir="ltr">
            {paperSums(config, level, round).map(({ a, sign, b, answer }, i) => (
              <li key={i}>
                <Line>{n(a)} <i>{SIGN[sign]}</i> {n(b)} <i>=</i> <Box width={15}>{n(answer)}</Box></Line>
              </li>
            ))}
          </ol>
          <span className="sm-paper-way" aria-hidden>
            <span><Hull /></span>
            {Array.from({ length: 10 }, (_, i) => <i key={i} />)}
          </span>
        </div>
      </WorksheetPage>
    ));
  }
  if (rounds[0].mode === 'ten') {
    return (
      <WorksheetPage instruction={t(PAPER[rounds[0].way])}>
        <ol className="sm-paper" data-columns={2} dir="ltr">
          {paperTen(rounds as TenRound[]).map((round, i) => <li key={i}><TenLine round={round} answers={answers} /></li>)}
        </ol>
      </WorksheetPage>
    );
  }
  const stories = paperHat(level, rounds as HatRound[]);
  // Where there are few things they are all drawn, to be counted. Otherwise a number stands beside one of them.
  const isDrawn = stories.every(({ steps }) => steps.reduce((sum, { count }) => sum + Math.abs(count), 0) <= 7);
  const thingOf = ({ kinds }: HatRound, kind: 0 | 1) => {
    const id = kinds[kind] ?? null;
    return <span className="sm-paper-thing">{id === null ? <Star isBlue={kind === 1} /> : <Picture resource={env.resource(id)} still alt="" />}</span>;
  };
  return (
    <WorksheetPage instruction={t(PAPER.hat)}>
      <ol className="sm-paper" data-columns={2} data-way="hat" dir="ltr">
        {stories.map((round, i) => (
          <li key={i}>
            <span className="sm-paper-story">
              {round.steps.map(({ kind, count }, k) => (
                <span key={k}>
                  <i data-out={count < 0 || undefined}>{count > 0 ? '+' : '−'}</i>
                  {isDrawn ? Array.from({ length: Math.abs(count) }, (_, j) => <span key={j}>{thingOf(round, kind)}</span>) : <>{n(Math.abs(count))}{thingOf(round, kind)}</>}
                </span>
              ))}
            </span>
            <span className="sm-paper-asks">
              <span className="sm-paper-hat"><HatBehind /><HatBefore /></span>
              {round.asks.map(({ of, answer }) => (
                <span key={of}>{round.kinds.length > 1 && round.kinds.map((_, kind) => (of === 'all' || of === kind) && <span key={kind}>{thingOf(round, kind as 0 | 1)}</span>)}<Box width={12}>{n(answer)}</Box></span>
              ))}
            </span>
          </li>
        ))}
      </ol>
    </WorksheetPage>
  );
}

const Line = ({ children }: { children: ReactNode }) => <span className="sm-paper-line">{children}</span>;
const Box = ({ width, children }: { width: number; children: ReactNode }) => <AnswerBox size={9.5} style={{ '--piece-w': `${width}mm` } as CSSProperties}>{children}</AnswerBox>;

function TenLine({ round, answers }: { round: TenRound; answers: boolean }) {
  const { n } = useLocale();
  if (round.way === 'friends') {
    const box = <Box width={12}>{n(round.answer)}</Box>;
    return (
      <>
        <span className="sm-paper-frame" aria-hidden>
          {Array.from({ length: 10 }, (_, i) => <i key={i} data-ball={i < round.have ? 'one' : answers ? 'two' : undefined} />)}
        </span>
        <Line>{round.isFirst ? box : n(round.have)} <i>+</i> {round.isFirst ? n(round.have) : box} <i>=</i> {n(10)}</Line>
      </>
    );
  }
  if (round.way === 'pairs') {
    const { numbers } = round;
    const friendOf = (i: number) => numbers.findIndex((value, k) => k !== i && isTen(value, numbers[i]));
    /** Both numbers of a pair get the same ring. The first pair has a round one. */
    const ringOf = (i: number) => {
      const friend = friendOf(i);
      return friend < 0 || !answers ? undefined : Math.min(i, friend) === numbers.findIndex((_, k) => friendOf(k) >= 0) ? 'one' : 'two';
    };
    return (
      <Line>
        {numbers.map((value, i) => <span key={i} className="sm-paper-number">{i > 0 && <i>+</i>}<b data-ring={ringOf(i)}>{n(value)}</b></span>)}
        <i>=</i>
        <Box width={13}>{n(round.answer)}</Box>
      </Line>
    );
  }
  const { a, b, fill, rest, answer } = round;
  return (
    <Line>{n(a)} <i>+</i> {n(b)} <i>=</i> {n(a)} <i>+</i> <Box width={8.5}>{n(fill)}</Box> <i>+</i> <Box width={8.5}>{n(rest)}</Box> <i>=</i> <Box width={13}>{n(answer)}</Box></Line>
  );
}
