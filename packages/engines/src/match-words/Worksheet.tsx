import { ExercisePages, FitText, JoinColumns, PictureBox, TickCircle, WritingLine, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { ReactNode } from 'react';
import type { WordsConfig, WordsRound } from './logic.ts';
import './match-words.css';
import { PAPER } from './strings.ts';

type ChoiceRound = Exclude<WordsRound, { mode: 'connect' }>;
type ConnectRound = Extract<WordsRound, { mode: 'connect' }>;

export function Worksheet({ config, rounds, env }: WorksheetProps<WordsConfig, WordsRound>) {
  // All rounds of an activity have the same mode.
  if (config.mode === 'connect') return <Joining rounds={rounds as ConnectRound[]} env={env} />;
  return config.mode === 'picture-to-word' ? <TickingWords rounds={rounds as ChoiceRound[]} env={env} /> : <TickingPictures rounds={rounds as ChoiceRound[]} env={env} />;
}

interface SheetProps<Round> {
  rounds: Round[];
  env: WorksheetProps['env'];
}

/** On paper a word is an outlined capsule. Before the word there may be a circle to tick. */
const PaperWord = ({ children, tick, big }: { children: string; tick?: ReactNode; big?: boolean }) => (
  <span className="mw-paper-one" data-big={big || undefined}>
    {tick}
    <FitText>{children}</FitText>
  </span>
);

/** A picture, words to tick, and a line to write the word once. */
function TickingWords({ rounds, env }: SheetProps<ChoiceRound>) {
  const { t } = useLocale();
  const nameOf = (id: string) => t(env.resource(id)?.name);
  const choices = Math.max(...rounds.map(({ choiceIds }) => choiceIds.length));
  return (
    <ExercisePages items={rounds} perPage={choices > 4 ? 3 : 4} instruction={t(PAPER.tickWord)}>
      {({ targetId, choiceIds }) => (
        <>
          <PictureBox resource={env.resource(targetId)} size={44} className="mw-paper-zero" />
          <div className="mw-paper-side">
            <div className="mw-paper-words">
              {choiceIds.map((id) => (
                <PaperWord key={id} tick={<TickCircle right={id === targetId} />}>
                  {nameOf(id)}
                </PaperWord>
              ))}
            </div>
            <WritingLine>{nameOf(targetId)}</WritingLine>
          </div>
        </>
      )}
    </ExercisePages>
  );
}

/** Millimetres beside the number of an exercise, and between two pictures. */
const ROW = 165;
const GAP = 5;

/** A word, and pictures to tick. */
function TickingPictures({ rounds, env }: SheetProps<ChoiceRound>) {
  const { t } = useLocale();
  const choices = Math.max(...rounds.map(({ choiceIds }) => choiceIds.length));
  const size = Math.min(33, Math.floor((ROW - GAP * (choices - 1)) / choices));
  return (
    <ExercisePages items={rounds} perPage={3} instruction={t(PAPER.tickPicture)}>
      {({ targetId, choiceIds }) => (
        <div className="mw-paper-side">
          <PaperWord big>{t(env.resource(targetId)?.name)}</PaperWord>
          <div className="mw-paper-pictures">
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
  );
}

const wordOf = (id: string) => `word ${id}`;

/** Pictures and words in two columns. Two short rounds share a page. */
function Joining({ rounds, env }: SheetProps<ConnectRound>) {
  const { t } = useLocale();
  const pairs = Math.max(...rounds.map(({ pictureIds }) => pictureIds.length));
  const perPage = pairs > 3 ? 1 : 2;
  const size = Math.min(40, Math.floor(200 / perPage / pairs) - 4);
  return (
    <ExercisePages items={rounds} perPage={perPage} instruction={t(PAPER.join)}>
      {({ pictureIds, wordIds }) => (
        <JoinColumns
          className="mw-paper-join"
          start={pictureIds.map((id) => ({ id, children: <PictureBox resource={env.resource(id)} size={size} className="mw-paper-zero" /> }))}
          end={wordIds.map((id) => ({ id: wordOf(id), children: <PaperWord big>{t(env.resource(id)?.name)}</PaperWord> }))}
          links={pictureIds.map((id) => ({ from: id, to: wordOf(id) }))}
        />
      )}
    </ExercisePages>
  );
}
