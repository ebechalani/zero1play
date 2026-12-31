import type { CSSProperties, ReactNode } from 'react';
import { AnswerBox, WorksheetPage, WritingLine, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { CodesConfig, CodesRound } from './logic.ts';
import { written } from './names.ts';
import { ExplainedNumeral, Numeral } from './numerals.tsx';
import './codes.css';
import './paper.css';
import { STONES, toRoman, WORTH } from './roman.ts';
import { Cell, Sign } from './signs.tsx';
import { PAPER } from './strings.ts';
import { signOf, tableOf, type Code } from './tables.ts';

/** Signs, numerals and lamps on paper. Whatever can be looked up in a table stands on the same page. */
export function Worksheet({ config: { mode }, rounds, answers }: WorksheetProps<CodesConfig, CodesRound>) {
  const { t, n } = useLocale();
  const isOnly = (...kinds: CodesRound['kind'][]) => rounds.every(({ kind }) => kinds.includes(kind));
  const isWords = rounds.some((round) => 'word' in round && [...round.word].length > 1);
  const todo =
    mode === 'roman' ? PAPER.roman
    : mode === 'binary' ? (isOnly('light') ? PAPER.light : PAPER.lamps)
    : isOnly('read') ? PAPER.read
    : isOnly('write') ? PAPER[mode]
    : PAPER.mixed;
  const perPage = mode === 'binary' || isWords ? 6 : mode === 'roman' ? 8 : 9;
  // Words in Morse code need the whole width, words in braille half of it.
  const cols = mode === 'binary' || (isWords && mode === 'morse') ? 1 : isWords || mode === 'roman' ? 2 : 3;
  const pages = Array.from({ length: Math.ceil(rounds.length / perPage) }, (_, page) => rounds.slice(page * perPage, (page + 1) * perPage));
  return pages.map((items, page) => (
    <WorksheetPage key={page} instruction={t(todo)} page={page + 1} pages={pages.length}>
      <div className="codes-paper" data-size={isWords ? 'words' : items.length > 6 ? undefined : 'big'}>
        <ol data-cols={cols}>
          {items.map((round, i) => (
            <li key={i}>
              <b>{n(page * perPage + i + 1)}</b>
              <Exercise round={round} answers={answers} />
            </li>
          ))}
        </ol>
        {mode === 'roman' ? <Worths /> : mode !== 'binary' && <SignTable code={mode} />}
      </div>
    </WorksheetPage>
  ));
}

function Exercise({ round, answers }: { round: CodesRound; answers: boolean }) {
  const { n, lang } = useLocale();
  switch (round.kind) {
    case 'read':
      return (
        <Letters word={round.word}>
          {(letter) => (
            <>
              <Sign code={round.code} sign={signOf(round.code, lang, letter)} />
              <AnswerBox size={12}>{written(letter, lang)}</AnswerBox>
            </>
          )}
        </Letters>
      );
    case 'write':
      return (
        <Letters word={round.word}>
          {(letter) => {
            const sign = signOf(round.code, lang, letter);
            return (
              <>
                <strong>{written(letter, lang)}</strong>
                {round.code === 'braille' ? <Cell dots={answers ? sign : ''} /> : <span className="codes-paper-strip">{answers && <Sign code="morse" sign={sign} />}</span>}
              </>
            );
          }}
        </Letters>
      );
    case 'read-number':
      if (round.system === 'binary') return <Lamps lamps={round.lamps} lit={round.value} before={<AnswerBox size={19}>{n(round.value)}</AnswerBox>} />;
      return (
        <span className="codes-paper-number" dir="ltr">
          <ExplainedNumeral value={round.value} below={round.look === 'plain' ? null : 'sticks'} />=<AnswerBox size={16} style={round.value > 999 ? ({ '--piece-w': '25mm' } as CSSProperties) : undefined}>{n(round.value)}</AnswerBox>
        </span>
      );
    case 'write-roman':
      return (
        <span className="codes-paper-number" dir="ltr">
          <strong>{n(round.value)}</strong>=
          <WritingLine height={14}>
            <Numeral text={toRoman(round.value)} />
          </WritingLine>
        </span>
      );
    case 'light':
      return <Lamps lamps={round.lamps} lit={answers ? round.value : 0} before={<strong>{n(round.value)}</strong>} />;
  }
}

/** Letter by letter, from left to right as signs are written. */
const Letters = ({ word, children }: { word: string; children(letter: string): ReactNode }) => (
  <span className="codes-paper-letters" dir="ltr">
    {/* Arabic is read the other way round, so an arrow shows where to begin. */}
    {useLocale().lang === 'ar' && [...word].length > 1 && <i className="codes-paper-arrow" />}
    {[...word].map((letter, i) => (
      <span key={i}>{children(letter)}</span>
    ))}
  </span>
);

/** Circles to colour. Those that shine are already coloured. */
function Lamps({ lamps, lit, before }: { lamps: number; lit: number; before: ReactNode }) {
  const { n } = useLocale();
  return (
    <span className="codes-paper-number" dir="ltr">
      {before}=
      <span className="codes-paper-lamps">
        {Array.from({ length: lamps }, (_, i) => 2 ** (lamps - 1 - i)).map((worth) => (
          <span key={worth} data-lit={(lit & worth) > 0 || undefined}>
            <i />
            {n(worth)}
          </span>
        ))}
      </span>
    </span>
  );
}

function SignTable({ code }: { code: Code }) {
  const { lang } = useLocale();
  const letters = [...tableOf(code, lang)];
  return (
    <div className="codes-paper-table" style={{ '--cols': code === 'braille' ? 10 : 6 } as CSSProperties}>
      {letters.map(([letter, sign]) => (
        <span key={letter}>
          <b>{written(letter, lang)}</b>
          <Sign code={code} sign={sign} />
        </span>
      ))}
    </div>
  );
}

/** What the stones are worth. */
function Worths() {
  const { n } = useLocale();
  return (
    <div className="codes-paper-table" dir="ltr" style={{ '--cols': 7 } as CSSProperties}>
      {STONES.map((stone) => (
        <span key={stone} data-stone>
          <Numeral text={stone} />
          <b>{n(WORTH[stone])}</b>
        </span>
      ))}
    </div>
  );
}
