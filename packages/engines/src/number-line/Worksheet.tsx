import type { ReactNode } from 'react';
import { ExercisePages, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { isWritten, lengthOf, marksOf, showsNumber } from './line.ts';
import type { NumberLineConfig, NumberLineRound, PlaceRound, ReadRound } from './logic.ts';
import './paper.css';
import type { StreetRound } from './street.ts';
import { PAPER } from './strings.ts';
import { useNumbers } from './useNumbers.ts';

/** Houses and lines for a pencil. */
export function Worksheet({ rounds, answers }: WorksheetProps<NumberLineConfig, NumberLineRound>) {
  const { t } = useLocale();
  const mode = rounds[0]?.mode;
  if (mode === undefined || mode === 'jump') return null;
  return (
    <ExercisePages items={rounds} perPage={mode === 'neighbours' ? 5 : 6} instruction={t(PAPER[mode])}>
      {(round) => (
        <div className="nl-paper" dir="ltr">
          {round.mode === 'neighbours' && <Houses round={round} answers={answers} />}
          {round.mode === 'read' && <Drawn round={round}>{(x, write) => <Flag x={x(round.value)} foot={LINE - 1.5} isTurned={x(round.value) > WIDTH - 24} text={answers ? write(round.value) : ''} />}</Drawn>}
          {round.mode === 'place' && (
            <Drawn round={round}>
              {(x, write) => (
                <>
                  <Flag x={WIDTH / 2 - 9} foot={20.5} text={write(round.value)} />
                  {answers && <path d={`M${WIDTH / 2 - 9} 20.5 ${x(round.value)} ${LINE - 1.2}`} className="nl-paper-answer" />}
                  {answers && <circle cx={x(round.value)} cy={LINE} r="1.8" className="nl-paper-spot" />}
                </>
              )}
            </Drawn>
          )}
        </div>
      )}
    </ExercisePages>
  );
}

/** Millimetres: how wide a line may be, and how far it lies from the upper edge. */
const WIDTH = 160;
const LINE = 25;
const INSET = 9;

/** The line with its marks and numbers. */
function Drawn({ round, children }: { round: ReadRound | PlaceRound; children(x: (value: number) => number, write: (value: number) => string): ReactNode }) {
  const { line } = round;
  const { write } = useNumbers(line.per);
  const x = (value: number) => INSET + ((value - line.from) / lengthOf(line)) * (WIDTH - 2 * INSET);
  const isOpen = round.mode === 'place' && round.isOpen;
  const high = (mark: number) => (isWritten(line, mark) ? 3 : 1.7);
  return (
    <svg viewBox={`0 0 ${WIDTH} 37`} className="nl-paper-line" aria-hidden>
      <path d={`M2 ${LINE}H${WIDTH - 2}`} />
      {marksOf(line).filter((mark) => !isOpen || isWritten(line, mark)).map((mark) => (
        <g key={mark}>
          <path d={`M${x(mark)} ${LINE - high(mark)}V${LINE + high(mark)}`} />
          {showsNumber(round, mark) && <text x={x(mark)} y={LINE + 9.4} textAnchor="middle" fontSize="6">{write(mark)}</text>}
        </g>
      ))}
      {children(x, write)}
    </svg>
  );
}

/** An empty flag to write on, 20 x 13 millimetres. */
const Flag = ({ x, foot, text, isTurned = false }: { x: number; foot: number; text: string; isTurned?: boolean }) => (
  <g transform={`translate(${x} ${foot})`}>
    <path d="M0 0V-20" />
    <path d={`M0-20${isTurned ? 'H-20V-7.5' : 'H20V-7.5'}H0Z`} className="nl-paper-cloth" />
    <text x={isTurned ? -10 : 10} y="-11.2" textAnchor="middle" fontSize="7">{text}</text>
  </g>
);

function Houses({ round: { houses, gaps }, answers }: { round: StreetRound; answers: boolean }) {
  const { n } = useLocale();
  const wide = 160 / 5;
  return (
    <svg viewBox="0 0 160 40" className="nl-paper-line" aria-hidden>
      {houses.map((value, i) => (
        <g key={i} transform={`translate(${(160 - houses.length * wide) / 2 + i * wide} 0)`}>
          <path d="M22 5.5V3.5h4v6" />
          <path d="M3 17 16 3.5 29 17Z" className="nl-paper-roof" />
          <path d="M5 17V38.5H27V17" />
          <circle cx="16" cy="11.8" r="2.2" />
          <rect x="6.8" y="19.5" width="18.4" height="10.5" rx="2.4" className="nl-paper-cloth" />
          <path d="M13.2 38.5V34.8a2.8 2.8 0 0 1 5.6 0V38.5" />
          {(!gaps.includes(i) || answers) && <text x="16" y="27.3" textAnchor="middle" fontSize="7" data-answer={gaps.includes(i) || undefined}>{n(value)}</text>}
        </g>
      ))}
      <path d="M0 38.5H160" />
    </svg>
  );
}
