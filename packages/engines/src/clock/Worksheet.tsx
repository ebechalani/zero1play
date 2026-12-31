import type { ReactNode } from 'react';
import { AnswerBox, ExercisePages, WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { useDigits } from './Digits.tsx';
import type { ClockConfig } from './logic.ts';
import { PaperClock } from './PaperClock.tsx';
import './paper.css';
import { answerOf, type ClockRound, type LaterRound } from './rounds.ts';
import { PAPER } from './strings.ts';
import { digitsOf } from './times.ts';
import { laterWords, timeWords } from './words.ts';

/** Clocks to read, clocks without hands, and clocks to draw for later. */
export function Worksheet({ config, rounds, env, answers }: WorksheetProps<ClockConfig, ClockRound>) {
  const { t } = useLocale();
  const write = useDigits();
  const { numbers, ring, day } = config.levels[env.difficulty];
  const { mode } = config;
  if (mode === 'later') {
    return (
      <ExercisePages items={rounds as LaterRound[]} perPage={4} instruction={t(PAPER.later)}>
        {(round) => (
          <div className="ck-paper-row">
            <PaperClock time={round.time} numbers={numbers} hasRing={ring} size={46} />
            <span className="ck-paper-later">
              <b>{t(laterWords(round.add, env.lang))}</b>
              <svg viewBox="0 0 40 12" aria-hidden><path d="M2 6H36M30 1.5 36 6 30 10.5" /></svg>
            </span>
            <span className="ck-paper-one">
              <PaperClock time={answers ? answerOf(round) : null} isAnswer numbers={numbers} hasRing={ring} size={46} />
              <WriteTime time={answerOf(round)} />
            </span>
          </div>
        )}
      </ExercisePages>
    );
  }
  return (
    <Cards items={rounds} instruction={t(PAPER[mode])}>
      {({ time, look }) =>
        mode === 'read' ? (
          <>
            <PaperClock time={time} numbers={numbers} hasRing={ring} size={55} />
            <WriteTime time={time} />
          </>
        ) : (
          <>
            <b className="ck-paper-ask" data-look={look} dir={look === 'digits' ? 'ltr' : undefined}>{look === 'digits' ? digitsOf(time, day).map(write).join(':') : t(timeWords(time, env.lang))}</b>
            <PaperClock time={answers ? time : null} isAnswer numbers={numbers} hasRing={ring} size={look === 'digits' ? 55 : 52} />
          </>
        )
      }
    </Cards>
  );
}

/** Two boxes with the dots between them. On paper there is no sky, so twelve hours are enough. */
function WriteTime({ time }: { time: number }) {
  const write = useDigits();
  const [hours, minutes] = digitsOf(time, false);
  return <span className="ck-paper-write" dir="ltr"><AnswerBox size={12}>{write(hours)}</AnswerBox><b>:</b><AnswerBox size={12}>{write(minutes)}</AnswerBox></span>;
}

/** Six on a page, two in each row. */
const PER_PAGE = 6;
function Cards({ items, instruction, children }: { items: readonly ClockRound[]; instruction: string; children(round: ClockRound): ReactNode }) {
  const { n } = useLocale();
  const pages = Math.ceil(items.length / PER_PAGE);
  return Array.from({ length: pages }, (_, page) => (
    <WorksheetPage key={page} instruction={instruction} page={page + 1} pages={pages}>
      <ol className="ck-paper-cards">
        {items.slice(page * PER_PAGE, (page + 1) * PER_PAGE).map((round, i) => (
          <li key={i}>
            {items.length > 1 && <b className="ck-paper-number">{n(page * PER_PAGE + i + 1)}</b>}
            {children(round)}
          </li>
        ))}
      </ol>
    </WorksheetPage>
  ));
}
