import { ExercisePages, WritingLine, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { OddConfig, OddRound } from './logic.ts';
import './odd-one-out.css';
import { Look } from './Place.tsx';
import { PAPER } from './strings.ts';
import { useRiddle } from './useRiddle.ts';

export function Worksheet({ rounds, env, answers }: WorksheetProps<OddConfig, OddRound>) {
  const { t } = useLocale();
  // Whoever can find even numbers can also write down why.
  const asksWhy = env.difficulty === 3;
  return (
    <ExercisePages items={rounds} perPage={asksWhy ? 4 : 5} instruction={asksWhy ? `${t(PAPER.cross)} ${t(PAPER.why)}` : t(PAPER.cross)}>
      {(round) => <Row round={round} env={env} answers={answers} asksWhy={asksWhy} />}
    </ExercisePages>
  );
}

/** Millimetres. */
const WIDTH = 158;

function Row({ round, env, answers, asksWhy }: Pick<WorksheetProps, 'env' | 'answers'> & { round: OddRound; asksWhy: boolean }) {
  const { t } = useLocale();
  const { things, odd, reason } = useRiddle(round, env);
  const size = Math.min(32, WIDTH / things.length - 4);
  return (
    <div className="odd-row">
      <div dir="ltr">
        {things.map((thing, i) => (
          <span key={thing.id} className="odd-print" style={{ width: `${size}mm`, height: `${size}mm` }}>
            <Look {...thing} />
            {answers && i === odd && (
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <path d="M14 14L86 86M86 14L14 86" stroke="#C62C4B" strokeWidth="7" strokeLinecap="round" />
              </svg>
            )}
          </span>
        ))}
      </div>
      {asksWhy ? <WritingLine height={9}>{t(reason)}</WritingLine> : answers && <p>{t(reason)}</p>}
    </div>
  );
}
