import { useDeferredValue, useMemo, useState } from 'react';
import { LANG_INFO, LANGS, type AdminItem, type LocalizedText } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, Checkbox, Chip, Panel, SearchField, Segmented, Toggle, useConfirm } from '@zero1/ui';
import { byId, useItems, useWorkspace } from '../../app/context.tsx';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { S as K } from '../../parts/strings.ts';
import { matches } from '../../parts/useListTools.tsx';
import { EVERYTHING } from '../library/find.ts';
import { atTheTop, shelf, useGrowing } from '../library/shelf.ts';
import type { Changes, Plan } from './changes.ts';
import { EntryDialog } from './EntryDialog.tsx';
import { P, S } from './strings.ts';
import { deleting, joining, lostNames, renaming, reword, sameName, tagUse, wordFor, wordsOf } from './tags.ts';
import { JoinDialog, TogetherBar } from './Together.tsx';
import { useChanges } from './useChanges.ts';
import { Uses } from './Uses.tsx';

const spot = atTheTop();
type TagItem = AdminItem<'tag'>;

/** All tags in three languages, with what carries them. */
export function TagList({ isAdding, onAdded }: { isAdding: boolean; onAdded(): void }) {
  const { t, tn, listOf, lang } = useLocale();
  const workspace = useWorkspace();
  const items = useItems('tag');
  const resources = useItems('resource');
  const confirm = useConfirm();
  const { run } = useChanges();
  const [words, setWords] = useState('');
  const [order, setOrder] = useState<'name' | 'use'>('name');
  const [chosen, setChosen] = useState<readonly string[]>([]);
  const [opened, setOpened] = useState<TagItem | null>(null);
  const [stranger, setStranger] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [isReady, setIsReady] = useState(false);

  // The own language comes first, whichever that is.
  const languages = [lang, ...LANGS.filter((one) => one !== lang)];
  const tags = useMemo(() => items.map(({ data }) => data), [items]);
  const { things, strangers } = useMemo(() => tagUse(tags, resources.map(({ data }) => data)), [tags, resources]);
  const countOf = (id: string) => things.get(id)?.length ?? 0;
  const wanted = useDeferredValue(words);
  const found = useMemo(() => {
    const byName = (a: TagItem, b: TagItem) => t(a.data.name).localeCompare(t(b.data.name), lang);
    return items.filter((item) => !wanted.trim() || matches(item as AdminItem, wanted)).sort((a, b) => (order === 'use' ? countOf(b.id) - countOf(a.id) : 0) || byName(a, b));
  }, [items, wanted, order, things, t, lang]);
  const { count, end } = useGrowing(found.length, `${wanted} ${order}`, spot);
  const together = items.filter(({ id }) => chosen.includes(id)).sort((a, b) => countOf(b.id) - countOf(a.id));

  const close = () => {
    setOpened(null);
    setStranger(null);
    setIsJoining(false);
    onAdded();
  };
  const withNewest = (make: (tags: TagItem[], things: AdminItem<'resource'>[]) => Changes): Plan => ({
    kinds: ['tag', 'resource'],
    make: () => make(workspace.all('tag').sort(byId), workspace.all('resource')),
  });
  const save = (name: LocalizedText, id: string) => {
    const message = t(S.created, { name: t(name) });
    if (opened) return run(withNewest((tags, things) => renaming(tags, things, opened, name, isReady ? 'published' : undefined)), message, { lost: lostNames(opened, name) });
    // When only the answer of the server got lost the last time, the pictures carry the name of that try by now.
    const old = (tags: TagItem[]) => (stranger ? wordsOf([{ id, name: { en: stranger } }, ...tags.map(({ data }) => data)], [id]) : new Set<string>());
    return run(withNewest((tags, things) => ({ create: [{ kind: 'tag', data: { id, name } }], change: reword(things, old(tags), wordFor(name)) })), message);
  };
  const remove = async (gone: readonly TagItem[]) => {
    const ids = gone.map(({ id }) => id);
    const carriers = new Set(ids.flatMap((id) => things.get(id) ?? [])).size;
    const name = listOf(gone.map(({ data }) => t(data.name)));
    if (!(await confirm({ title: t(K.deleteTitle, { name }), message: tn(P.deleteTag, carriers), confirmLabel: t(K.delete), danger: true }))) return;
    close();
    setChosen(chosen.filter((id) => !ids.includes(id)));
    await run(withNewest((tags, things) => deleting(tags, things, ids)), t(K.deleted, { name }));
  };
  const join = async (id: string) => {
    const ids = [id, ...together.map((item) => item.id).filter((other) => other !== id)];
    close();
    setChosen([]);
    await run(withNewest((tags, things) => joining(tags, things, ids)), () => t(S.joined, { name: t(workspace.item('tag', id)?.data.name) }));
  };

  return (
    <div className="entries">
      <div className="list-tools">
        <SearchField label={t(S.findTag)} value={words} onChange={setWords} />
        <Segmented hideLabel label={t(S.sort)} value={order} onChange={setOrder} options={[{ value: 'name', label: t(S.byName) }, { value: 'use', label: t(S.byUse) }]} />
      </div>
      {strangers.size > 0 && (
        <Panel title={t(S.notTranslated)} description={t(S.notTranslatedText)}>
          <div className="strangers">
            {[...strangers].map(([word, ids]) => (
              <Chip key={word} label={`${word} (${ids.length})`} icon="translate" onSelect={() => setStranger(word)} />
            ))}
          </div>
        </Panel>
      )}
      {found.length === 0 ? (
        <p className="quiet">{t(K.nothingFound)}</p>
      ) : (
        <ul className="entry-list" data-columns="names">
          {found.slice(0, count).map((item) => {
            const { id, data, status } = item;
            const name = t(data.name) || id;
            return (
              <li key={id} data-chosen={chosen.includes(id) || undefined}>
                <Checkbox label={t(S.chooseOne, { name })} hideLabel checked={chosen.includes(id)} onChange={(on) => setChosen(on ? [...chosen, id] : chosen.filter((other) => other !== id))} />
                <button
                  type="button"
                  onClick={() => {
                    setIsReady(false);
                    setOpened(item);
                  }}
                >
                  {languages.map((one) => (
                    <span key={one} lang={one} dir={LANG_INFO[one].dir} data-own={one === lang || undefined} data-missing={!data.name[one] || undefined}>
                      {data.name[one] || LANG_INFO[one].nativeName}
                      {!data.name[one] && <span className="sr-only"> {t(S.notTranslated)}</span>}
                    </span>
                  ))}
                </button>
                {status !== 'published' && <StatusBadge status={status} />}
                <Uses count={countOf(id)} onShow={() => (shelf.search = { ...EVERYTHING, tag: wordFor(data.name) })} />
              </li>
            );
          })}
        </ul>
      )}
      <div ref={end} />
      <TogetherBar count={chosen.length} onClear={() => setChosen([])}>
        <Button variant="primary" icon="link" disabled={chosen.length < 2} onClick={() => setIsJoining(true)}>
          {t(S.join)}
        </Button>
        <Button icon="trash" className="together-delete" aria-label={t(K.delete)} onClick={() => void remove(together)}>
          {t(K.delete)}
        </Button>
      </TogetherBar>
      {(opened || isAdding || stranger) && (
        <EntryDialog
          key={opened?.id ?? stranger}
          kind="tag"
          icon="tag"
          title={opened ? t(S.editTag) : stranger ? t(S.translate, { word: stranger }) : t(S.addTag)}
          name={opened?.data.name ?? (stranger ? { en: stranger } : {})}
          help={opened ? t(S.renameHelp) : undefined}
          problemWith={(name) => {
            const other = sameName(tags, opened?.id ?? null, name);
            // Two tags that shared a word before may go on like that.
            return other && !(opened && sameName([other], null, opened.data.name)) ? t(S.taken, { name: t(other.name) }) : undefined;
          }}
          onSave={save}
          onDelete={opened ? () => void remove([opened]) : undefined}
          onClose={close}
        >
          {opened && opened.status !== 'published' && <Toggle row label={t(K.published)} help={t(K.publishedHelp)} checked={isReady} onChange={setIsReady} />}
        </EntryDialog>
      )}
      {isJoining && together.length > 1 && (
        <JoinDialog text={t(S.joinTagsText)} options={together.map(({ id, data }) => ({ id, name: data.name, detail: tn(P.things, countOf(id)) }))} onJoin={(id) => void join(id)} onClose={close} />
      )}
    </div>
  );
}
