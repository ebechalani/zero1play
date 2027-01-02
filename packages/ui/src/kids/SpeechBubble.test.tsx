// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react';
import { LocaleProvider } from '@zero1/i18n';
import type { Lang } from '@zero1/core';
import { afterEach, expect, it } from 'vitest';
import { Plate } from './Plate.tsx';
import { SpeechBubble } from './SpeechBubble.tsx';

afterEach(cleanup);

const arabicIn = (lang: Lang, words: React.ReactNode) => {
  const { container } = render(<LocaleProvider lang={lang}>{words}</LocaleProvider>);
  return [...container.querySelectorAll('span[lang=ar]')].map((span) => span.textContent);
};

it('gives Arabic words in another language the letters and the spaces of Arabic', () => {
  expect(arabicIn('en', <SpeechBubble>Hello مَايَا كَرِيم, and مايا!</SpeechBubble>)).toEqual(['مَايَا كَرِيم', 'مايا']);
  expect(document.querySelector('.z1-bubble-text')!.textContent).toBe('Hello مَايَا كَرِيم, and مايا!');
  cleanup();
  expect(arabicIn('fr', <Plate>Chez مايا</Plate>)).toEqual(['مايا']);
});
it('leaves words alone where there is nothing to do', () => {
  // The last one is written with a mark of its own on the "e".
  expect(arabicIn('en', <SpeechBubble>{'Hello Maya and Ele\u0301a!'}</SpeechBubble>)).toEqual([]);
  expect(arabicIn('ar', <SpeechBubble>مَرْحَبًا يَا Maya!</SpeechBubble>)).toEqual([]);
});
it('keeps a word with hyphens on one line, also beside other things', () => {
  render(
    <SpeechBubble>
      Y a-t-il un chat ?<b>!</b>
    </SpeechBubble>,
  );
  expect(document.querySelector('.z1-bubble-text')!.textContent).toBe('Y a-\u2060t-\u2060il un chat ?!');
});
