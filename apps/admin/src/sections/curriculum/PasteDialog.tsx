import { useMemo, useState } from 'react';
import { CURRICULUM_LEVELS, LANG_INFO, LANGS, type Lang } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Badge, Button, Dialog, Segmented, SelectField, TextArea, useToast, type SelectFieldProps } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { S as C } from '../categories/strings.ts';
import { useChanges } from '../categories/useChanges.ts';
import { S as L } from '../library/strings.ts';
import { readColumns, readRows, withColumn, type Column } from './paste.ts';
import { planEntries, previewOf, type Plan } from './plan.ts';
import { LEVELS, P, S } from './strings.ts';
import { adding, levelsBelow, mustBeThere, treeOf, wayTo, withNewest, type Entry } from './tree.ts';
import { closeForm, turn, useShown } from './view.ts';

/** The server takes this many at once. */
const MOST = 1000;

/** A list from a spreadsheet or a document, and what becomes of it. Nothing is saved before somebody has seen it. */
export function PasteDialog({ entry, text: pasted = '', onClose }: { entry: Entry; text?: string; onClose(): void }) {
  const { t, tn, n, lang: own } = useLocale();
  const { items } = useShown();
  const workspace = useWorkspace();
  const toast = useToast();
  const { run, isBusy } = useChanges();
  const [text, setText] = useState(pasted);
  const [ownColumns, setOwnColumns] = useState<Column[]>([]);
  const [ownLang, setOwnLang] = useState<Lang>();
  const reading = useMemo(() => {
    const usual = readColumns(readRows(text), entry, own);
    // What was corrected counts as long as the list looks the same.
    return { ...usual, columns: ownColumns.length === usual.columns.length ? ownColumns : usual.columns, lang: ownLang ?? usual.lang };
  }, [text, entry, own, ownColumns, ownLang]);
  const plan = useMemo(() => planEntries(reading, entry), [reading, entry]);
  const rows = useMemo(() => previewOf(items, plan, entry), [items, plan, entry]);
  const count = plan.nodes.length;
  const isEmpty = reading.rows.length === 0;
  const canSave = count <= MOST && (count > 0 || plan.texts.size > 0);

  const save = async () => {
    if (!canSave) return;
    let made = plan;
    const isSaved = await run(
      withNewest(workspace, (newest) => {
        // Somebody else may have added a part of the list by now. Or all of it is there already, and only the answer got lost.
        made = planEntries(reading, mustBeThere(treeOf(newest), entry.id));
        return adding(newest, made.nodes, made.texts);
      }),
      ({ created, after }) => (created.length > 0 ? tn(P.added, created.length) : after.length > 0 ? t(S.completedAll) : null),
    );
    if (!isSaved) return;
    if (made.nodes.length === 0 && made.texts.size === 0) toast.info(t(S.nothingNew));
    // Everything new is in view.
    const all = new Set([...made.known, ...made.nodes.map(({ id }) => id)]);
    const saved = previewOf(workspace.all('curriculum'), { nodes: [], known: all }, entry);
    turn([...wayTo(entry), entry, ...saved.map((row) => row.entry).filter(({ children }) => children.length > 0)], true);
    onClose();
    closeForm();
  };
  return (
    <Dialog
      open
      onClose={onClose}
      onSubmit={() => void save()}
      size="xl"
      icon="import"
      title={t(S.paste)}
      description={t(S.pasteBelow, { name: t(entry.data.title) || t(C.noName) })}
      footer={
        <>
          <Button onClick={onClose}>{t(C.cancel)}</Button>
          <Button type="submit" variant="primary" disabled={!canSave} loading={isBusy}>
            {count > 0 ? tn(P.add, count) : t(canSave ? S.complete : L.add)}
          </Button>
        </>
      }
    >
      <div className="paste">
        <div className="paste-source">
          <TextArea
            label={t(S.cells)}
            help={t(S.cellsHelp)}
            value={text}
            onChange={setText}
            dir="auto"
            wrap="off"
            data-autofocus
            // The first columns say more than the last ones, where the browser would stay.
            onPaste={({ currentTarget }) => requestAnimationFrame(() => currentTarget.scrollTo(0, 0))}
          />
          {!isEmpty && (
            <>
              <Columns {...reading} parent={entry} onChange={setOwnColumns} />
              <Segmented label={t(S.listLang)} value={reading.lang} onChange={setOwnLang} options={LANGS.map((value) => ({ value, label: LANG_INFO[value].nativeName }))} />
            </>
          )}
        </div>
        <section className="paste-result" aria-label={t(S.result)}>
          <h3>{t(S.result)}</h3>
          {isEmpty ? <p className="quiet">{t(S.resultText)}</p> : <Result plan={plan} rows={rows} lang={reading.lang} />}
          {count > MOST && <p className="paste-problem">{t(S.tooMany, { most: n(MOST) })}</p>}
        </section>
      </div>
    </Dialog>
  );
}

/** What every column holds, with a few of its cells. */
function Columns({ columns, rows, parent, onChange }: { columns: readonly Column[]; rows: readonly string[][]; parent: Entry; onChange(columns: Column[]): void }) {
  const { t, n } = useLocale();
  const isOutline = rows.every((row) => row.filter(Boolean).length <= 1);
  const levels = levelsBelow(parent);
  const options: SelectFieldProps<Column>['options'] = [
    { label: t(S.entry), options: CURRICULUM_LEVELS.filter((level) => levels.includes(level)).map((value) => ({ value, label: t(LEVELS[value]) })) },
    { label: t(S.sameEntry), options: [...LANGS.map((value) => ({ value, label: LANG_INFO[value].nativeName })), { value: 'notes', label: t(S.notes) }] },
    { value: '', label: t(S.leaveOut) },
  ];
  return (
    <fieldset className="paste-columns">
      <legend>{t(isOutline ? S.lines : S.columns)}</legend>
      {/* A box of their own: among the cells of a grid, Safari counts the title as the first one. */}
      <div>
        {columns.map((column, i) => {
          const cells = [...new Set(rows.map((row) => row[i]).filter(Boolean))].slice(0, 3);
          return (
            <SelectField
              key={i}
              label={t(isOutline ? S.depth : S.column, { n: n(i + 1) })}
              help={<bdi>{cells.join(' · ')}</bdi>}
              value={column}
              onChange={(to) => onChange(withColumn(columns, i, to))}
              options={options}
            />
          );
        })}
      </div>
    </fieldset>
  );
}

/** The tree that comes out. What is there already is muted. */
function Result({ plan, rows, lang: first }: { plan: Plan; rows: ReturnType<typeof previewOf>; lang: Lang }) {
  const { t } = useLocale();
  if (rows.length === 0) return <p className="quiet">{t(S.noColumn)}</p>;
  return (
    <>
      {plan.nodes.length === 0 && plan.texts.size === 0 && <p className="quiet">{t(S.nothingNew)}</p>}
      <ul>
        {rows.map(({ entry: { id, data, item }, depth }) => {
          const more = plan.texts.get(id);
          const title = { ...more?.title, ...data.title };
          const notes = { ...more?.notes, ...data.notes };
          return (
            <li key={id} data-known={(item && !more) || undefined} style={{ paddingInlineStart: `${0.75 + depth * 1.25}rem` }}>
              <span>
                {[first, ...LANGS.filter((lang) => lang !== first)].map(
                  (lang) =>
                    title[lang] && (
                      <span key={lang} lang={lang} dir={LANG_INFO[lang].dir}>
                        {title[lang]}
                      </span>
                    ),
                )}
                {t(notes) && (
                  <small>
                    <bdi>{t(notes)}</bdi>
                  </small>
                )}
              </span>
              {item && <Badge tone={more ? 'blue' : 'neutral'}>{t(more ? S.completed : S.known)}</Badge>}
              <small>{t(LEVELS[data.level])}</small>
            </li>
          );
        })}
      </ul>
    </>
  );
}
