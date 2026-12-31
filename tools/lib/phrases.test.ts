// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { ENGINES } from '@zero1/engines/logic.ts';
import { loadEngineView } from '@zero1/engines/views.ts';
import { allPhrases, type Phrase } from '@zero1/i18n';
import { phrasesIn, readPhrases } from './phrases.ts';

it('reads the texts of a file as the app will know them', () => {
  const source = `
    export const S = defineStrings('home', { play: { en: 'Play', fr: \`Jouer\`, ar: 'العب' }, 'go-on': { en: "Go on", fr: "Continuer", ar: "متابعة" } });
    function Stars() {
      const stars = definePlural('home.stars', { en: { one: '{count} star', other: '{count} stars' }, fr: { other: '{count}' }, ar: { two: 'نجمتان', other: '{count}' } });
    }`;
  expect(phrasesIn(source, 'home.tsx')).toEqual([
    { id: 'home.play', en: 'Play', fr: 'Jouer', ar: 'العب' },
    { id: 'home.go-on', en: 'Go on', fr: 'Continuer', ar: 'متابعة' },
    { id: 'home.stars.one', en: '{count} star', fr: '', ar: '', form: 'one' },
    { id: 'home.stars.two', en: '', fr: '', ar: 'نجمتان', form: 'two' },
    { id: 'home.stars.other', en: '{count} stars', fr: '{count}', ar: '{count}', form: 'other' },
  ]);
});

it('looks through what only the type checker reads', () => {
  const texts = `{ king: { en: 'King', fr: 'Roi', ar: 'ملك' } }`;
  const written = [{ id: 'chess.king', en: 'King', fr: 'Roi', ar: 'ملك' }];
  expect(phrasesIn(`defineStrings('chess', ${texts} satisfies Record<Kind, object>)`, 'chess.ts')).toEqual(written);
  expect(phrasesIn(`defineStrings('chess', ${texts} as const)`, 'chess.ts')).toEqual(written);
});

it('refuses texts that it cannot read, instead of leaving them out', () => {
  expect(() => phrasesIn(`defineStrings('home', { play: { en: hello, fr: 'a', ar: 'b' } })`, 'home.ts')).toThrow(/home\.ts.*"home"/);
  expect(() => phrasesIn(`defineStrings('home', { ...others })`, 'home.ts')).toThrow(/not written out/);
  expect(() => phrasesIn(`defineStrings(name, { play: { en: 'a', fr: 'a', ar: 'b' } })`, 'home.ts')).toThrow(/not written out/);
});

it('finds exactly the texts that the running app knows', async () => {
  const parts = import.meta.glob(['../../apps/play/src/**/*.{ts,tsx}', '!**/*.test.{ts,tsx}', '!**/main.tsx', '!**/test-kit.tsx']);
  await Promise.all([...Object.values(parts).map((load) => load()), ...Object.keys(ENGINES).map(loadEngineView)]);
  const byId = (phrases: Phrase[]) => Object.fromEntries(phrases.map((phrase) => [phrase.id, phrase]));
  const { phrases } = readPhrases();
  expect(phrases.length).toBeGreaterThan(1000);
  expect(byId(phrases)).toEqual(byId(allPhrases()));
  expect(new Set(phrases.map(({ id }) => id)).size).toBe(phrases.length);
}, 300_000);
