// A proper quiz sheet: circles to tick, or words to ring with a pencil.
import { ExercisePages, Picture, TickCircle, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { askOf, wordsOf } from './ask.ts';
import type { QuizConfig, QuizRound } from './logic.ts';
import type { GrammarRound, OwnRound, WorldRound } from './plan.ts';
import { ClassSign } from './Sign.tsx';
import { CLASS_WORDS, S } from './strings.ts';
import './quiz.css';

type Props = WorksheetProps<QuizConfig, QuizRound>;

/** Letters of a question with its answers. Longer ones need more room. */
const LONG = 150;

export function Worksheet(props: Props) {
  const { t } = useLocale();
  const { rounds, env, answers } = props;
  const sentences = rounds.filter((round): round is GrammarRound => round.mode === 'grammar');
  if (sentences.length > 0) {
    return (
      <ExercisePages items={sentences} perPage={7} instruction={t(S.circle)}>
        {(round) => <Sentence round={round} hasAnswers={answers} />}
      </ExercisePages>
    );
  }
  const asks = rounds.flatMap((round) => (round.mode === 'own' || round.mode === 'world' ? [round] : []));
  const lengths = asks.map((round) => {
    const { question, answers } = askOf(round, env.lang);
    return question.length + answers.reduce((sum, { text }) => sum + text.length, 0);
  });
  return (
    <ExercisePages items={asks} perPage={Math.max(...lengths) > LONG ? 4 : 5} instruction={t(S.tick)}>
      {(round) => <Question round={round} env={env} hasAnswers={answers} />}
    </ExercisePages>
  );
}

function Question({ round, env, hasAnswers }: { round: OwnRound | WorldRound; env: Props['env']; hasAnswers: boolean }) {
  const { n, lang } = useLocale();
  const { question, answers, rightId, picture, fact, lang: written } = askOf(round, lang);
  const digits = (text: string) => text.replace(/\d/g, (digit) => n(Number(digit)));
  const drawing = picture ? env.resource(picture) : undefined;
  return (
    <div className="quiz-paper" lang={written} dir={written === 'ar' ? 'rtl' : 'ltr'}>
      <div className="quiz-paper-ask">
        <p>{digits(question)}</p>
        {drawing && <Picture resource={drawing} still alt="" />}
      </div>
      <ul data-few={answers.every(({ text }) => text.length < 34) || undefined}>
        {answers.map(({ id, text, picture }) => (
          <li key={id}>
            <TickCircle right={id === rightId} />
            {picture && <Picture resource={env.resource(picture)} still alt="" />}
            <span>{digits(text)}</span>
          </li>
        ))}
      </ul>
      {hasAnswers && fact && <small>{digits(fact)}</small>}
    </div>
  );
}

function Sentence({ round, hasAnswers }: { round: GrammarRound; hasAnswers: boolean }) {
  const { t } = useLocale();
  const words = wordsOf(round);
  const { one, all } = CLASS_WORDS[round.ask];
  const count = words.filter(({ kind }) => kind === round.ask).length;
  return (
    <div className="quiz-paper">
      <div className="quiz-paper-class">
        <ClassSign kind={round.ask} size={34} />
        <span>{PAPER(t(count > 1 ? all : one))}</span>
      </div>
      <p className="quiz-paper-sentence">
        {words.map(({ text, after, kind }, i) => (
          <span key={i} data-right={(hasAnswers && kind === round.ask) || undefined}>
            <span>{text}</span>
            {after}
          </span>
        ))}
      </p>
    </div>
  );
}
