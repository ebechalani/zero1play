import { expect, it } from 'vitest';
import { langOf } from './script.ts';

it('knows an Arabic name on an English page', () => {
  expect(['مايا', 'Maya', 'Élodie', 'كريم K', '', '٣', '123'].map(langOf)).toEqual(['ar', undefined, undefined, 'ar', undefined, 'ar', undefined]);
});
