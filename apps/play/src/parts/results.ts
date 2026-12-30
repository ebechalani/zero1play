import { useCallback } from 'react';
import { attemptsToCsv, type Attempt, type Profile } from '@zero1/core';
import { defineStrings, useLocale } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';
import { useSaving } from '../app/saving.ts';

const S = defineStrings('results', {
  file: { en: 'Zero1 results', fr: 'Résultats Zero1', ar: 'نتائج زيرو ون' },
});

/** Saves plays as a table for Excel and other spreadsheets. False when somebody changed their mind. */
export function useSaveResults(): (attempts: readonly Attempt[], children: readonly Pick<Profile, 'id' | 'name'>[]) => Promise<boolean> {
  const app = useApp();
  const saving = useSaving();
  const { t, lang } = useLocale();
  return useCallback(
    (attempts, children) => {
      const activities = [...app.library.activities(), ...app.workshop.getState().activities];
      // Excel splits columns where the decimal sign is not: in French that is the semicolon.
      const table = attemptsToCsv(attempts, activities, children, lang, lang === 'fr' ? ';' : ',');
      // The name of a child may hold signs that no file name can.
      const about = children.length === 1 ? children[0].name.replace(/[\\/:*?"<>|]+/g, ' ') : '';
      const name = [t(S.file), about.trim(), new Date().toISOString().slice(0, 10)].filter(Boolean).join(' ');
      return saving.file({ name: `${name}.csv`, bytes: new TextEncoder().encode(table), mime: 'text/csv' });
    },
    [app, saving, t, lang],
  );
}
