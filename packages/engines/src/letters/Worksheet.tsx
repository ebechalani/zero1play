import type { CSSProperties } from 'react';
import { createRng } from '@zero1/core';
import { ALPHABET, ExercisePages, PictureBox, TickCircle, useWorksheet, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { scriptOf, WellFace } from './Board.tsx';
import type { BalloonsRound, BuildRound, GuessRound, LettersConfig, LettersRound, MissingRound } from './logic.ts';
import './letters.css';
import './paper.css';
import { WELL } from './room.ts';
import { partsOf } from './shape.ts';
import { S } from './strings.ts';
import { areKin, lettersOf } from './words.ts';

type Props<R> = Omit<WorksheetProps<LettersConfig, LettersRound>, 'rounds'> & { rounds: R[] };

/** The same rounds with a pencil. */
export function Worksheet({ rounds, ...rest }: WorksheetProps<LettersConfig, LettersRound>) {
  switch (rounds[0]?.mode) {
    case 'missing': return <Gaps rounds={rounds as MissingRound[]} {...rest} />;
    case 'guess': return <Hidden rounds={rounds as GuessRound[]} {...rest} />;
    case 'build': return <Mixed rounds={rounds as BuildRound[]} {...rest} />;
    case 'in-word': return <Balloons rounds={rounds as BalloonsRound[]} {...rest} />;
  }
}

/** A word with boxes to write into. `most` is the width it may take, in millimetres. */
function PaperWord({ word, wells, most, faint = false }: { word: string; wells: readonly number[]; most: number; faint?: boolean }) {
  const { t, lang, dir } = useLocale();
  const { answers } = useWorksheet();
  const letters = lettersOf(t(word));
  const well = WELL[scriptOf(lang)] * 1.15;
  const ems = wells.length * well + (letters.length - wells.length) * 0.66;
  return (
    <span className="le-paper-word" dir={dir} lang={lang} style={{ '--letter': `${Math.min(13, most / ems)}mm`, '--well': `${well}em` } as CSSProperties}>
      {partsOf(letters, wells).map((part) =>
        part.kind === 'run' ? (
          <span key={part.from} className="le-run">{part.text}</span>
        ) : (
          <span key={part.at} className="le-well" data-filled={answers || undefined} data-faint={(faint && !answers) || undefined}>
            <span className="le-face">
              <WellFace part={part} isFilled={answers || faint} isFaint={false} isThere={(at) => !wells.includes(at)} />
            </span>
          </span>
        ),
      )}
    </span>
  );
}

/** Letters to choose from. */
const Letters = ({ signs }: { signs: readonly string[] }) => (
  <span className="le-paper-letters">
    {signs.map((sign, i) => <b key={i}>{sign}</b>)}
  </span>
);

function Gaps({ rounds, env }: Props<MissingRound>) {
  const { t } = useLocale();
  return (
    <ExercisePages items={rounds} perPage={5} instruction={t(S.paperMissing)}>
      {({ resourceId, word, gaps, choices }) => (
        <>
          <PictureBox resource={env.resource(resourceId)} size={34} />
          <span className="le-paper-desk">
            <PaperWord word={word} wells={gaps} most={112} />
            {choices && <Letters signs={choices} />}
          </span>
        </>
      )}
    </ExercisePages>
  );
}

function Mixed({ rounds, env }: Props<BuildRound>) {
  const { t } = useLocale();
  return (
    <ExercisePages items={rounds} perPage={5} instruction={t(S.paperBuild)}>
      {({ resourceId, word, tray, isOutlined }) => (
        <>
          <PictureBox resource={env.resource(resourceId)} size={34} />
          <span className="le-paper-desk">
            <Letters signs={tray} />
            <PaperWord word={word} wells={lettersOf(word).map((_, i) => i)} most={112} faint={isOutlined} />
          </span>
        </>
      )}
    </ExercisePages>
  );
}

/** On paper nobody can answer a guess. So the letters are there, mixed, with two too many, and the first one stands in its place. */
function Hidden({ rounds, env }: Props<GuessRound>) {
  const { t, lang } = useLocale();
  const { answers } = useWorksheet();
  return (
    <ExercisePages items={rounds} perPage={5} instruction={t(S.paperGuess)}>
      {({ resourceId, word }, index) => {
        const letters = lettersOf(word);
        const signs = letters.map(({ sign }) => sign.toLowerCase());
        const rng = createRng(index + word.length * 31);
        const extra = rng.shuffle(ALPHABET[lang].filter((letter) => !signs.some((sign) => areKin(sign, letter)))).slice(0, 2);
        const kind = env.catalog.categories.find(({ id }) => id === env.resource(resourceId)?.category)?.name;
        return (
          <>
            <span className="le-paper-flower">{answers ? <PictureBox resource={env.resource(resourceId)} size={26} plain /> : <PaperFlower />}</span>
            <span className="le-paper-desk">
              <span className="le-paper-clouds" style={{ '--cloud': `${Math.min(14, 92 / (letters.length + 1) - 1)}mm` } as CSSProperties}>
                <span>{t(kind)}</span>
                {rng.shuffle([...signs.slice(1), ...extra]).map((sign, i) => (
                  <b key={i}>
                    <svg viewBox="0 0 100 66" aria-hidden="true">
                      <path d="M22 60a18 18 0 0 1-3-35A24 24 0 0 1 64 15a21 21 0 0 1 21 12 17 17 0 0 1-5 33Z" fill="#fff" stroke="#1E2A5A" strokeWidth="2.5" />
                    </svg>
                    <i>{sign}</i>
                  </b>
                ))}
              </span>
              <PaperWord word={word} wells={letters.flatMap((_, i) => (i === 0 ? [] : [i]))} most={122} />
            </span>
          </>
        );
      }}
    </ExercisePages>
  );
}

const PaperFlower = () => (
  <svg viewBox="0 0 60 90" aria-hidden="true" fill="#fff" stroke="#1E2A5A" strokeWidth="1.8" strokeLinejoin="round">
    <path d="M30 88V48M30 74c-11 0-17-6-18-16 11 0 18 6 18 16ZM30 80c0-10 6-16 17-17 0 11-6 17-17 17Z" />
    {Array.from({ length: 6 }, (_, i) => <circle key={i} cx="30" cy="13" r="8.5" transform={`rotate(${i * 60} 30 27)`} />)}
    <circle cx="30" cy="27" r="8" />
  </svg>
);

function Balloons({ rounds, env }: Props<BalloonsRound>) {
  const { t, lang } = useLocale();
  const { answers } = useWorksheet();
  return (
    <ExercisePages items={rounds} perPage={4} instruction={t(S.paperBalloons)}>
      {({ sign, balloons }) => {
        const size = Math.min(23, 132 / balloons.length - 2);
        return (
          <>
            <span className="le-paper-sign" lang={lang}>{t(sign)}</span>
            <span className="le-paper-balloons">
              {balloons.map(({ id, word, at }) => (
                <span key={id} style={{ width: `${132 / balloons.length}mm` }}>
                  <PictureBox resource={env.resource(id)} size={size} />
                  <span className="le-paper-name" lang={lang} style={{ fontSize: `${Math.min(6.5, 132 / balloons.length / (word.replace(/\p{Mn}/gu, '').length * 0.62))}mm` }}>
                    {partsOf(lettersOf(t(word)), [], answers ? at : []).map((part) => part.kind === 'run' && <span key={part.from} className="le-run" data-marked={part.marked || undefined}>{part.text}</span>)}
                  </span>
                  <TickCircle right={at.length > 0} />
                </span>
              ))}
            </span>
          </>
        );
      }}
    </ExercisePages>
  );
}
