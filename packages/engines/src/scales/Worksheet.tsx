import type { ReactNode } from 'react';
import { AnswerBox, ExercisePages, Picture, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { allHome, wayToBalance } from './balance.ts';
import type { Load, ScalesConfig, ScalesRound } from './logic.ts';
import './paper.css';
import { PAPER } from './strings.ts';
import { useWeightWords, type WeightWords } from './words.ts';

/** Draw what is missing and write the sum, or read off how heavy the parcel is. */
export function Worksheet({ config: { mode }, rounds, env, answers }: WorksheetProps<ScalesConfig, ScalesRound>) {
  const { t } = useLocale();
  return (
    <ExercisePages items={rounds} perPage={mode === 'weigh' ? 4 : 3} instruction={t(PAPER[mode])}>
      {(round) => <Exercise {...{ round, env, answers }} />}
    </ExercisePages>
  );
}

function Exercise({ round, env, answers }: Pick<WorksheetProps<ScalesConfig, ScalesRound>, 'env' | 'answers'> & { round: ScalesRound }) {
  const { t, dir } = useLocale();
  const { mode, unit, left, supply, both, facts, isMixed } = round;
  const words = useWeightWords(unit);
  const way = wayToBalance(round, allHome(round)) ?? [];
  const missing = (side: 'left' | 'right') => way.flatMap(({ index, to }) => (to === side ? [supply[index]] : []));
  const draw = (loads: readonly Load[], isAnswer = false) =>
    loads.map(({ id, value }, i) => (
      <span key={`${isAnswer}${i}`} className="scales-paper-load" data-answer={isAnswer || undefined}>
        {id === undefined ? <PaperWeight value={value} words={words} /> : <Picture resource={env.resource(id)} still alt="" />}
      </span>
    ));

  if (mode === 'weigh') {
    const [{ value }] = left;
    return (
      <div className="scales-paper" data-mode={mode}>
        <PaperBalance left={<PaperParcel />} right={draw(missing('right'))} />
        <span className="scales-paper-sum" dir={dir}>
          <AnswerBox className="scales-paper-box">{words.write(value)}</AnswerBox>
          {isMixed && <span className="scales-paper-part">= <AnswerBox className="scales-paper-box">{words.writeSmall(value)}</AnswerBox></span>}
        </span>
      </div>
    );
  }
  const sumOf = (loads: readonly Load[]) => <span className="scales-paper-terms">{loads.map((load) => words.write(load.value)).join(' + ')}</span>;
  return (
    <div className="scales-paper" data-mode={mode}>
      <PaperBalance left={<>{draw(left)}{answers && draw(missing('left'), true)}</>} right={answers && draw(missing('right'), true)} />
      <div className="scales-paper-side">
        {facts.map(({ one, count, of }) => (
          <span key={one} className="scales-paper-fact" dir="ltr">
            <Picture resource={env.resource(one)} still alt="" />
            <b>=</b>
            {Array.from({ length: count }, (_, i) => <Picture key={i} resource={env.resource(of)} still alt="" />)}
          </span>
        ))}
        {facts.length > 0 && (
          <span className="scales-paper-only" dir={dir}>
            <span className="scales-paper-note">{t(PAPER.only)}</span>
            {[...new Set(supply.map(({ id }) => id!))].map((id) => <Picture key={id} resource={env.resource(id)} still alt="" />)}
          </span>
        )}
        {mode === 'numbers' && (
          <>
            <span className="scales-paper-note">{t(PAPER.choose)}</span>
            <span className="scales-paper-choice" dir="ltr">{draw(supply)}</span>
            <span className="scales-paper-sum" dir="ltr">
              {sumOf(left)}
              {both && <span className="scales-paper-part">+ <AnswerBox className="scales-paper-box" style={{ width: '15mm' }}>{sumOf(missing('left'))}</AnswerBox></span>}
              <span className="scales-paper-part">= <AnswerBox className="scales-paper-box">{sumOf(missing('right'))}</AnswerBox></span>
            </span>
          </>
        )}
      </div>
    </div>
  );
}

/** Lines, so that a pencil can be seen on it and no printer needs much ink. */
const PaperBalance = ({ left, right }: { left: ReactNode; right: ReactNode }) => (
  <div className="scales-paper-balance" dir="ltr">
    <span className="scales-paper-pan">{left}</span>
    <span className="scales-paper-pan">{right}</span>
    <svg viewBox="0 0 200 52" aria-hidden>
      <g fill="#fff" stroke="#1e2a5a" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M94 24h12l10 20H84Z" />
        <rect x="62" y="43" width="76" height="7.5" rx="3.7" />
        <rect x="42" y="19.5" width="116" height="5.5" rx="2.7" />
        <path d="M4 2h86c0 9-13 14.5-26 14.5H30C17 16.5 4 11 4 2ZM110 2h86c0 9-13 14.5-26 14.5h-34c-13 0-26-5.5-26-14.5Z" />
        <path d="M44 16.5h6v3h-6ZM150 16.5h6v3h-6Z" />
        <circle cx="100" cy="22" r="8.5" />
      </g>
      <path d="M100 23v-6" stroke="#1e2a5a" strokeWidth="2" strokeLinecap="round" />
      <circle cx="100" cy="23.5" r="1.8" fill="#1e2a5a" />
    </svg>
  </div>
);

function PaperWeight({ value, words }: { value: number; words: WeightWords }) {
  const { number, sign } = words.onWeight(value);
  return <span className="scales-paper-weight" data-long={number.length > 2 || undefined}><b>{number}</b>{sign && <small>{sign}</small>}</span>;
}

const PaperParcel = () => (
  <svg className="scales-paper-parcel" viewBox="0 0 60 54" aria-hidden>
    <g fill="#fff" stroke="#1e2a5a" strokeWidth="1.8" strokeLinejoin="round">
      <rect x="5" y="20" width="50" height="33" rx="4" />
      <rect x="2" y="13" width="56" height="10" rx="3" />
      <path d="M26 13h8v40h-8Z" />
      <ellipse cx="22" cy="8" rx="7" ry="4.5" transform="rotate(18 22 8)" />
      <ellipse cx="38" cy="8" rx="7" ry="4.5" transform="rotate(-18 38 8)" />
      <circle cx="30" cy="10.5" r="3.5" />
    </g>
  </svg>
);
