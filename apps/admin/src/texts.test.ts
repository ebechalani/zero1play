// @vitest-environment happy-dom
// Every text of the portal, in all three languages. Loading all parts makes them known.
import { expect, it } from 'vitest';
import { allPhrases, phraseProblems } from '@zero1/i18n';

it('is complete and well written', async () => {
  const parts = import.meta.glob(['./**/*.{ts,tsx}', '!./**/*.test.{ts,tsx}', '!./main.tsx', '!./test-kit.tsx'], { eager: false });
  await Promise.all(Object.values(parts).map((load) => load()));
  const phrases = allPhrases().filter(({ id }) => id.startsWith('admin'));
  expect(phrases.length).toBeGreaterThan(300);
  expect(phrases.flatMap((phrase) => phraseProblems(phrase).map((problem) => `${phrase.id}  ${problem}`))).toEqual([]);
}, 300_000);
