// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import type { Lang } from '@zero1/core';
import type { Phrase } from '@zero1/i18n';
import type { Workspace } from '../../app/workspace.ts';
import { openWorkspace, show } from '../../test-kit.tsx';
import { createEdits, type Edits } from './edits.ts';
import { TextsTable } from './TextsTable.tsx';
import { textsOf } from './texts.ts';

const PHRASES: Phrase[] = [
  { id: 'app.home.play', en: 'Play', fr: 'Jouer', ar: 'اِلْعَبْ' },
  { id: 'app.home.hello', en: 'Hello, {name}!', fr: 'Bonjour, {name} !', ar: 'مَرْحَبًا يَا {name}!' },
  { id: 'app.home.stars.one', form: 'one', en: '{count} star', fr: '{count} étoile', ar: 'نَجْمَةٌ وَاحِدَة' },
  { id: 'app.home.stars.two', form: 'two', en: '', fr: '', ar: 'نَجْمَتَان' },
  { id: 'app.home.stars.other', form: 'other', en: '{count} stars', fr: '{count} étoiles', ar: '{count} نَجْمَة' },
];

let workspace: Workspace;
let edits: Edits;
const field = (id: string, lang: Lang) => document.querySelector<HTMLTextAreaElement>(`[data-cell="${id}:${lang}"]`)!;
const goTo = (id: string, lang: Lang) => act(() => field(id, lang).focus());
const type = (id: string, lang: Lang, value: string) => {
  goTo(id, lang);
  fireEvent.change(field(id, lang), { target: { value } });
};

beforeEach(async () => {
  workspace = await openWorkspace();
  edits = createEdits(workspace);
  show(
    <div className="portal-page library">
      <TextsTable texts={textsOf(PHRASES)} edits={edits} />
    </div>,
    workspace,
  );
});
afterEach(cleanup);

it('saves when somebody leaves the table, and shows the original below', async () => {
  type('app.home.play', 'fr', 'Vas-y');
  act(() => field('app.home.play', 'fr').blur());
  await edits.save();
  expect(workspace.item('translation', 'app.home.play')?.data.text).toEqual({ fr: 'Vas-y' });
  fireEvent.click(await screen.findByText('Put it back'));
  await edits.save();
  expect(field('app.home.play', 'fr').value).toBe('Jouer');
  expect(screen.queryByText('Put it back')).toBeNull();
});

it('leaves an emptied field empty until somebody goes on', () => {
  type('app.home.play', 'en', '');
  expect(field('app.home.play', 'en').value).toBe('');
  goTo('app.home.play', 'fr');
  expect(field('app.home.play', 'en').value).toBe('Play');
});

it('says what is missing, and puts it in', () => {
  type('app.home.hello', 'en', 'Good morning');
  expect(field('app.home.hello', 'en').getAttribute('aria-invalid')).toBe('true');
  fireEvent.click(screen.getByText('Add {name}'));
  expect(field('app.home.hello', 'en').value).toBe('Good morning {name}');
  expect(field('app.home.hello', 'en').getAttribute('aria-invalid')).toBeNull();
});

it('goes down in a language with Enter, and brings back what was there with Escape', () => {
  type('app.home.play', 'ar', 'هَيَّا');
  fireEvent.keyDown(field('app.home.play', 'ar'), { key: 'Escape' });
  expect(field('app.home.play', 'ar').value).toBe('اِلْعَبْ');
  fireEvent.keyDown(field('app.home.play', 'ar'), { key: 'Enter' });
  expect(document.activeElement).toBe(field('app.home.hello', 'ar'));
  fireEvent.keyDown(field('app.home.hello', 'ar'), { key: 'Enter', shiftKey: true });
  expect(document.activeElement).toBe(field('app.home.play', 'ar'));
});

it('has a field for every form of a language, and says for which numbers', () => {
  const captions = [...document.querySelectorAll('td')].slice(-3).map((cell) => [...cell.querySelectorAll('small')].map(({ textContent }) => textContent));
  expect(captions).toEqual([['For 1', 'For 0, 2 and more'], ['For 0 and 1', 'For 2 and more'], ['For 1', 'For 2', 'For 0, 3 and more']]);
});
