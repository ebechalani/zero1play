import type { CSSProperties } from 'react';
import { ExercisePages, FitText, PictureBox, TickCircle, WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import './listen-select.css';
import type { ListenConfig, ListenRound } from './logic.ts';
import { PAPER } from './strings.ts';

/** Millimetres. The room beside the number of an exercise, and its height when three or four share a page. */
const WIDTH = 165;
const HEIGHT = { 3: 68, 4: 50 };
/** Between two pictures. The circle to tick needs a part of it. */
const GAP = 4;
/** A word that everybody may read, with the space below it. */
const WORD = 13;
const BIGGEST = 52;

/** Somebody reads a word aloud, and everybody ticks its picture. The words are only on the teacher's copy. */
export function Worksheet({ config: { prompt, showWord }, rounds, env, answers }: WorksheetProps<ListenConfig, ListenRound>) {
  const { t } = useLocale();
  const isSound = prompt === 'sound';
  const hasWord = showWord && !isSound;
  const choices = Math.max(...rounds.map(({ choiceIds }) => choiceIds.length));
  const rows = choices > 5 ? 2 : 1;
  // Six exercises are three and three, and then there is room for bigger pictures.
  const perPage = rows === 1 && Math.ceil(rounds.length / Math.ceil(rounds.length / 4)) === 4 ? 4 : 3;
  const cols = Math.ceil(choices / rows);
  const size = Math.floor(Math.min(BIGGEST, WIDTH / cols - GAP, (HEIGHT[perPage] - (hasWord ? WORD : 0)) / rows - GAP));
  return (
    <>
      {answers && <WordList rounds={rounds} env={env} instruction={t(isSound ? PAPER.makeSounds : PAPER.readWords)} />}
      <ExercisePages items={rounds} perPage={perPage} instruction={t(isSound ? PAPER.tickSound : hasWord ? PAPER.readWord : PAPER.tickWord)}>
        {({ targetId, choiceIds }) => (
          <div className="ls-paper">
            {rounds.length > 1 && <PaperToy />}
            {hasWord && (
              <span className="ls-paper-word">
                <FitText>{t(env.resource(targetId)?.name)}</FitText>
              </span>
            )}
            <div className="ls-paper-pictures" style={{ '--cols': cols, '--size': `${size}mm`, rowGap: `${GAP}mm` } as CSSProperties}>
              {choiceIds.map((id) => (
                <span key={id}>
                  <PictureBox resource={env.resource(id)} size={size} />
                  <TickCircle right={id === targetId} />
                </span>
              ))}
            </div>
          </div>
        )}
      </ExercisePages>
    </>
  );
}

/** The toy as an outline: here is something to listen to. */
const PaperToy = () => (
  <svg viewBox="0 0 56 32" className="ls-paper-toy" aria-hidden>
    <circle cx="28" cy="16" r="10.5" />
    <circle cx="28" cy="16" r="3.4" />
    <path d="M12.5 8.5a17 17 0 0 0 0 15M43.5 8.5a17 17 0 0 1 0 15M5.5 4.5a25 25 0 0 0 0 23M50.5 4.5a25 25 0 0 1 0 23" />
  </svg>
);

/** So many words stand in one column. */
const LINES = 10;

/** What there is to read aloud, for the teacher. */
function WordList({ rounds, env, instruction }: Pick<WorksheetProps<ListenConfig, ListenRound>, 'rounds' | 'env'> & { instruction: string }) {
  const { t, n } = useLocale();
  const cols = Math.ceil(rounds.length / LINES);
  return (
    <WorksheetPage instruction={instruction}>
      <ol className="ls-paper-list" style={{ '--cols': cols, '--lines': Math.ceil(rounds.length / cols) } as CSSProperties}>
        {rounds.map(({ targetId }, i) => (
          <li key={i}>
            <b>{n(i + 1)}</b>
            <PictureBox resource={env.resource(targetId)} size={15} plain />
            <FitText>{t(env.resource(targetId)?.name)}</FitText>
          </li>
        ))}
      </ol>
    </WorksheetPage>
  );
}
