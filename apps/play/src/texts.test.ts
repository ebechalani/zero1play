// @vitest-environment happy-dom
// Every text that the app itself brings, in all three languages. Loading all parts makes them known.
import { expect, it } from 'vitest';
import { ENGINES } from '@zero1/engines/logic.ts';
import { loadEngineView } from '@zero1/engines/views.ts';
import { allPhrases, phraseProblems, unvowelledWords } from '@zero1/i18n';

/** Texts that children read or hear. Everything else is for grown-ups, who read without vowel marks. */
const FOR_CHILDREN = new RegExp(
  `^(app\\.(kids|home|play|worlds|players|head|reward|room|avatar|earn)|avatar|companion|player|stage|rope|ui\\.kids|${Object.keys(ENGINES).join('|')})\\.(?!(info|editor)\\.)`,
);

it('is complete and well written', async () => {
  const parts = import.meta.glob(['./**/*.{ts,tsx}', '!./**/*.test.{ts,tsx}', '!./main.tsx', '!./test-kit.tsx'], { eager: false });
  await Promise.all([...Object.values(parts).map((load) => load()), ...Object.keys(ENGINES).map(loadEngineView)]);

  const phrases = allPhrases();
  expect(phrases.length).toBeGreaterThan(500);
  const problems = phrases.flatMap((phrase) => {
    const found = phraseProblems(phrase);
    if (FOR_CHILDREN.test(phrase.id) && unvowelledWords(phrase.ar).length > 0) found.push('ar: children need vowel marks');
    return found.map((problem) => `${phrase.id}  ${problem}`);
  });
  expect(problems).toEqual([]);
}, 300_000);
