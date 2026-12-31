import { useEffect, useRef, useState } from 'react';
import { Icon } from '@zero1/art';
import { LANG_INFO, newId, type CurriculumNode } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, SelectField, TextField, useToast } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { useAttempt } from '../../app/errors.ts';
import { useSaveKey } from '../../parts/ItemPage.tsx';
import { S as K } from '../../parts/strings.ts';
import { applyChanges } from '../categories/changes.ts';
import { S as C } from '../categories/strings.ts';
import { S as L } from '../library/strings.ts';
import { useInView } from './focus.ts';
import { LEVELS, NEW, S } from './strings.ts';
import { adding, levelsBelow, usualLevel, withNewest, type Entry } from './tree.ts';
import { ask, closeForm, useSettle, useShown, view } from './view.ts';

type Name = Pick<CurriculumNode, 'id' | 'level' | 'title'>;

/** Writes one entry after the other below another one. Without a parent it is a new curriculum. */
export function AddEntry({ parent }: { parent: Entry | null }) {
  const { t, lang } = useLocale();
  const { tree } = useShown();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const toast = useToast();
  const [level, setLevel] = useState(usualLevel(parent)!);
  const [text, setText] = useState('');
  const [unsaved, setUnsaved] = useState<readonly Name[]>([]);
  const [saving, setSaving] = useState(0);
  const [last, setLast] = useState('');
  /** A new curriculum that is on its way. */
  const [made, setMade] = useState('');
  /** Belongs to what is in the field, however often somebody tries to save it. When only the answer got lost, it is not there twice. */
  const [id, setId] = useState(() => newId('curriculum'));
  /** Whoever writes quickly does not have to wait. When something cannot be saved, what follows stays back with it, in its order. */
  const queue = useRef(Promise.resolve(true));
  const form = useRef<HTMLFormElement>(null);
  useInView(form);
  const levels = levelsBelow(parent);
  const names: Name[] = text.trim() ? [...unsaved, { id, level, title: { [lang]: text.trim() } }] : [...unsaved];

  /** Tells whether everything that was entered is saved. */
  const add = async (): Promise<boolean> => {
    if (names.length === 0 || made) return queue.current;
    const nodes = names.map((name) => ({ ...name, parentId: parent?.id ?? null, order: 0, sample: false }));
    if (parent) {
      setText('');
      setId(newId('curriculum'));
      setUnsaved([]);
    } else setMade(id);
    setSaving((count) => count + 1);
    const plan = withNewest(workspace, (items) => adding(items, nodes));
    const work = queue.current.then(async (isSaved) => isSaved && !!(await attempt(() => applyChanges(workspace, plan))));
    queue.current = work;
    const isSaved = await work;
    setSaving((count) => count - 1);
    if (isSaved) setLast(t(names.at(-1)!.title));
    else {
      queue.current = Promise.resolve(true);
      if (!parent) setMade('');
      else if (workspace.item('curriculum', parent.id)) setUnsaved((now) => [...now, ...names]);
      // Somebody else has deleted what they belong to, and this form goes with it. So the names have to be somewhere else.
      else toast.error(t(K.notSaved), { message: names.map(({ title }) => t(title)).join(' · '), duration: null });
    }
    return isSaved;
  };
  const close = (isSaved: boolean) => isSaved && closeForm();
  useSaveKey(names.length > 0, add);
  useSettle(names.length > 0 || saving > 0 ? add : null);
  // What comes next in a new curriculum is its first grade.
  useEffect(() => {
    if (tree.byId.has(made)) view.setState({ form: { kind: 'add', id: made } });
  }, [tree, made]);

  return (
    <form
      ref={form}
      className="entry-form"
      onSubmit={(event) => {
        event.preventDefault();
        void add();
      }}
      onKeyDown={(event) => event.key === 'Escape' && void queue.current.then(close)}
    >
      <div className="entry-fields">
        <TextField
          label={t(NEW[level])}
          help={parent && t(S.addHelp)}
          value={text}
          onChange={setText}
          lang={lang}
          unit={LANG_INFO[lang].shortName}
          autoComplete="off"
          readOnly={made !== ''}
          onPaste={(event) => {
            const pasted = event.clipboardData.getData('text/plain');
            if (!parent || !/[\t\r\n]/.test(pasted.trim())) return;
            event.preventDefault();
            void ask({ kind: 'paste', id: parent.id, text: pasted });
          }}
        />
        {levels.length > 1 && <SelectField label={t(S.kind)} value={level} onChange={setLevel} options={levels.map((value) => ({ value, label: t(LEVELS[value]) }))} />}
      </div>
      {unsaved.length > 0 && (
        <p className="entry-unsaved">
          <Icon name="error" />
          <span>
            {t(K.notSaved)}: <bdi>{unsaved.map(({ title }) => t(title)).join(' · ')}</bdi>
          </span>
        </p>
      )}
      <div className="entry-buttons">
        <Button type="submit" variant="primary" icon="plus" disabled={names.length === 0} loading={made !== ''}>
          {t(L.add)}
        </Button>
        <Button variant="quiet" onClick={() => void add().then(close)}>
          {t(L.done)}
        </Button>
        {parent && (
          <Button icon="import" onClick={() => void ask({ kind: 'paste', id: parent.id })}>
            {t(S.paste)}
          </Button>
        )}
      </div>
      <span className="sr-only" role="status">
        {last && t(C.created, { name: last })}
      </span>
    </form>
  );
}
