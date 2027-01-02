import type { ReactNode } from 'react';
import { ExercisePages, UNKNOWN, WritingLine, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { toCss } from './color.ts';
import type { MixConfig, MixRound, PaintRound } from './logic.ts';
import { nameOf } from './names.ts';
import './paper.css';
import { mixPaint, only, PAINTS, type Paint } from './pigments.ts';
import { COLORS, PAPER } from './strings.ts';
import { Sign } from './Signs.tsx';

const colorOf = (paint: Paint) => toCss(mixPaint(only(paint)));

/** Circles that overlap when two colours make a third one, and drops to count when it is about how much of each. */
export function Worksheet({ rounds, answers }: WorksheetProps<MixConfig, MixRound>) {
  const { t } = useLocale();
  const paints = rounds.filter((round): round is PaintRound => round.medium === 'paint');
  const isSimple = paints.every(({ room }) => room === 2);
  return (
    <ExercisePages items={paints} perPage={isSimple ? 3 : 5} instruction={t(isSimple ? PAPER.todo : PAPER.drops)}>
      {(round) => (isSimple ? <Circles round={round} answers={answers} /> : <Drops round={round} answers={answers} />)}
    </ExercisePages>
  );
}

const usedIn = ({ wanted }: PaintRound) => PAINTS.filter((_, i) => wanted[i] > 0);

function Named({ paint, children }: { paint: Paint; children?: ReactNode }) {
  const { t } = useLocale();
  return (
    <span className="mix-paper-name">
      {children ?? <Sign of={paint} />}
      <b dir="auto">{t(COLORS[paint])}</b>
    </span>
  );
}

function Circles({ round, answers }: { round: PaintRound; answers: boolean }) {
  const { t } = useLocale();
  const [one, other] = usedIn(round);
  const made = mixPaint(round.wanted);
  return (
    <div className="mix-paper mix-paper-circles" dir="ltr">
      <Named paint={one} />
      <svg viewBox="0 0 120 74" aria-hidden>
        {answers && <circle cx="42" cy="37" r="34" fill={colorOf(one)} />}
        {answers && <circle cx="78" cy="37" r="34" fill={colorOf(other)} />}
        <path d="M60 8.200A34 34 0 0 1 60 65.800A34 34 0 0 1 60 8.200Z" fill={answers ? toCss(made) : 'none'} />
        <g fill="none" stroke="#1E2A5A" strokeWidth="1.200"><circle cx="42" cy="37" r="34" /><circle cx="78" cy="37" r="34" /></g>
        {!answers && <text x="60" y="44" textAnchor="middle" fontSize="20" fontWeight="700" fill="#8593C4">{t(UNKNOWN)}</text>}
      </svg>
      <Named paint={other} />
      <span className="mix-paper-line" dir="auto"><WritingLine>{t(COLORS[nameOf(made)])}</WritingLine></span>
    </div>
  );
}

const DROP = 'M20 2C28 14 36 22 36 32A16 16 0 0 1 4 32C4 22 12 14 20 2Z';

function Drops({ round, answers }: { round: PaintRound; answers: boolean }) {
  const { t } = useLocale();
  const made = mixPaint(round.wanted);
  return (
    <div className="mix-paper mix-paper-drops" dir="ltr">
      {usedIn(round).map((paint, i) => (
        <span key={paint} className="mix-paper-part">
          {i > 0 && <i>+</i>}
          <Named paint={paint}>
            <span className="mix-paper-count">
              {Array.from({ length: round.wanted[PAINTS.indexOf(paint)] }, (_, k) => (
                <span key={k}>
                  <svg viewBox="0 0 40 50" aria-hidden><path d={DROP} fill={answers ? colorOf(paint) : 'none'} stroke="#1E2A5A" strokeWidth="2" /></svg>
                  <Sign of={paint} />
                </span>
              ))}
            </span>
          </Named>
        </span>
      ))}
      <i>=</i>
      <svg className="mix-paper-made" viewBox="0 0 40 50" aria-hidden><path d={DROP} fill={answers ? toCss(made) : 'none'} stroke="#1E2A5A" strokeWidth="1.300" /></svg>
      <span className="mix-paper-line" dir="auto"><WritingLine height={12}>{t(COLORS[nameOf(made)])}</WritingLine></span>
    </div>
  );
}
