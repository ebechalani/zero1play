import type { Rules } from '../schema/index.ts';

/** What the player counted while a child played. */
export interface SessionTally {
  /** Questions that were right the first time. */
  firstTry: number;
  questions: number;
  mistakes: number;
  hints: number;
  completed: boolean;
}

export interface SessionScore {
  /** Share of the questions that were right the first time, 0 to 1. */
  accuracy: number;
  stars: 0 | 1 | 2 | 3;
}

/** Where the third star lies between the pass mark (0) and perfect (1). */
const EXCELLENT = 0.6;

/**
 * Finishing always earns a star. The second one asks for the pass mark without
 * leaning on hints, the third for nearly everything right the first time and
 * without help. Activities without scoring only reward finishing.
 */
export function scoreSession(tally: SessionTally, rules: Pick<Rules, 'scoring' | 'passAccuracy'>): SessionScore {
  const questions = Math.max(0, tally.questions);
  const firstTry = Math.min(Math.max(0, tally.firstTry), questions);
  // An activity without questions, such as free exploring, cannot be done wrong.
  const accuracy = questions > 0 ? firstTry / questions : Number(tally.completed);

  if (!tally.completed) return { accuracy, stars: 0 };
  if (rules.scoring === 'none') return { accuracy, stars: 1 };

  const reaches = (mark: number) => accuracy + 1e-9 >= mark;
  const guesses = Math.max(0, tally.mistakes - (questions - firstTry));
  const passed = reaches(rules.passAccuracy) && tally.hints <= questions / 2;
  if (!passed) return { accuracy, stars: 1 };
  const excellent = reaches(rules.passAccuracy + (1 - rules.passAccuracy) * EXCELLENT) && tally.hints + guesses <= questions / 5;
  return { accuracy, stars: excellent ? 3 : 2 };
}
