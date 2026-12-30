import { useEffect, useRef, useState } from 'react';
import { LANGS, type LocalizedText } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, LocalizedField, SelectField } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { useSaveKey } from '../../parts/ItemPage.tsx';
import { S as K } from '../../parts/strings.ts';
import { S as C } from '../categories/strings.ts';
import { useChanges } from '../categories/useChanges.ts';
import { useInView } from './focus.ts';
import { LEVELS, S } from './strings.ts';
import { isWritten, levelsFor, rewriting, type Entry } from './tree.ts';
import { closeForm, view } from './view.ts';

const isSame = (a: LocalizedText = {}, b: LocalizedText = {}) => LANGS.every((lang) => (a[lang] ?? '') === (b[lang] ?? ''));

/** The names of an entry and what there is to say about it, in the place of its row. */
export function EntryForm({ entry }: { entry: Entry }) {
  const { t, lang } = useLocale();
  const { run, isBusy } = useChanges();
  const workspace = useWorkspace();
  const [before] = useState(() => workspace.item('curriculum', entry.id)?.data ?? entry.data);
  const [title, setTitle] = useState(before.title);
  const [notes, setNotes] = useState(before.notes ?? {});
  const [level, setLevel] = useState(before.level);
  const [isMissing, setIsMissing] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const levels = levelsFor(entry);
  const isDirty = level !== before.level || !isSame(title, before.title) || !isSame(notes, before.notes);
  useInView(form);

  const save = async (): Promise<boolean> => {
    if (!isWritten(title)) {
      setIsMissing(true);
      form.current!.querySelector<HTMLElement>(`input[lang="${lang}"]`)!.focus();
      return false;
    }
    const isSaved = !isDirty || (await run(rewriting(before, { level, title, notes }), t(C.created, { name: t(title) })));
    if (isSaved) closeForm();
    return isSaved;
  };
  useSaveKey(isDirty && !isBusy, save);
  useEffect(() => view.setState({ settle: isDirty ? save : null }));

  return (
    <form
      ref={form}
      className="entry-form"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      onKeyDown={(event) => event.key === 'Escape' && closeForm()}
    >
      <LocalizedField label={t(C.names)} layout="stack" value={title} onChange={setTitle} error={isMissing && !isWritten(title) && t(K.missing)} />
      <LocalizedField label={t(S.notes)} optional multiline rows={2} value={notes} onChange={setNotes} />
      {levels.length > 1 && <SelectField label={t(S.kind)} value={level} onChange={setLevel} options={levels.map((value) => ({ value, label: t(LEVELS[value]) }))} />}
      <div className="entry-buttons">
        <Button type="submit" variant="primary" loading={isBusy}>
          {t(K.save)}
        </Button>
        <Button variant="quiet" onClick={closeForm}>
          {t(C.cancel)}
        </Button>
      </div>
    </form>
  );
}
