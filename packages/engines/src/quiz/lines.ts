// A question as a teacher writes it, in one line: "What is the capital of Lebanon? = Beirut / Paris / Cairo".
import type { LocalizedText } from '@zero1/core';
import { text } from '../kit/pictures.ts';

export const OWN = { questions: 40, letters: 300, answers: 6 };

export interface Question {
  question: string;
  /** The first one is right. */
  answers: string[];
}
type Problem = 'equals' | 'question' | 'answers' | 'many' | 'twice';

const same = (answer: string) => answer.toLowerCase().replace(/\s+/g, ' ');

/** Reads a line, or says what is missing. A sum may have a sign of its own: the last "=" counts. */
export function readLine(line: string): Question | Problem {
  const at = line.lastIndexOf('=');
  if (at === -1) return 'equals';
  const question = line.slice(0, at).trim();
  if (!question) return 'question';
  const end = line.slice(at + 1);
  // "1/2 / 1/4": where there are strokes with room around them, only those count.
  const answers = end.split(/\s\/\s/.test(end) ? /\s\/\s/ : '/').map((answer) => answer.trim()).filter(Boolean);
  if (answers.length < 2) return 'answers';
  if (answers.length > OWN.answers) return 'many';
  if (new Set(answers.map(same)).size < answers.length) return 'twice';
  return { question, answers };
}

const isQuestion = (read: Question | Problem): read is Question => typeof read === 'object';
export const questionsIn = (lines: readonly string[]): Question[] => lines.map(readLine).filter(isQuestion);

const PROBLEMS: Record<Problem, LocalizedText> = {
  equals: text('“=” is missing between the question and its answers.', 'il manque « = » entre la question et ses réponses.', 'تنقص علامة "=" بين السؤال وأجوبته.'),
  question: text('the question before “=” is missing.', 'il manque la question avant « = ».', 'ينقص السؤال قبل علامة "=".'),
  answers: text('write at least two answers with “/” between them.', 'écrivez au moins deux réponses séparées par « / ».', 'اكتب جوابين على الأقل وافصل بينهما بعلامة "/".'),
  many: text(`there are more than ${OWN.answers} answers.`, `il y a plus de ${OWN.answers} réponses.`, `عدد الأجوبة أكثر من ${OWN.answers}.`),
  twice: text('the same answer is there twice.', 'la même réponse est écrite deux fois.', 'الجواب نفسه مكتوب مرتين.'),
};

/** What is wrong with the lines that cannot be used. */
export const problemsIn = (lines: readonly string[]): LocalizedText[] =>
  lines.flatMap((line, i) => {
    const read = readLine(line);
    if (isQuestion(read)) return [];
    const { en, fr, ar } = PROBLEMS[read];
    return text(`Line ${i + 1}: ${en}`, `Ligne ${i + 1} : ${fr}`, `السطر ${i + 1}: ${ar}`);
  });
