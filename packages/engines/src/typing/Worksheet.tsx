import type { CSSProperties } from 'react';
import { ExercisePages, PictureBox, useWorksheet, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { TypingConfig, TypingRound, WordRound } from './logic.ts';
import { formsOf } from './spell.ts';
import { S } from './strings.ts';
import './pages.css';
import { isGiven } from './words.ts';

/** Millimetres for the boxes, beside the picture. */
const ROW = 112;

/** A picture, and a box for every letter of its name. The easy ones are written in grey, to be traced. */
export function Worksheet({ rounds, env }: WorksheetProps<TypingConfig, TypingRound>) {
  const { t, dir } = useLocale();
  const { answers } = useWorksheet();
  return (
    <ExercisePages items={rounds as WordRound[]} perPage={5} instruction={t(S.onPaper)}>
      {({ resourceId, word, sight }) => {
        const signs = [...word];
        const forms = formsOf(signs);
        return (
          <>
            <PictureBox resource={env.resource(resourceId)} size={36} />
            <span className="ty-boxes" dir={dir} style={{ '--box': `${Math.min(17, ROW / signs.length - 1.5)}mm` } as CSSProperties}>
              {signs.map((sign, i) =>
                isGiven(sign) ? <b key={i}>{sign}</b> : <span key={i} data-trace={(!answers && sight === 'letters') || undefined}>{answers || sight === 'letters' ? forms[i] : null}</span>,
              )}
            </span>
          </>
        );
      }}
    </ExercisePages>
  );
}
