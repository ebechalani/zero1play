import { useDeferredValue, useMemo, useState } from 'react';
import { LANG_INFO, LANGS, newId, type AdminItem, type LocalizedText } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, Checkbox, Chip, Panel, SearchField, Segmented, Toggle, useConfirm } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { S as K } from '../../parts/strings.ts';
import { matches } from '../../parts/useListTools.tsx';
import { EVERYTHING } from '../library/find.ts';
import { atTheTop, shelf, useGrowing } from '../library/shelf.ts';
import { changeOf } from './changes.ts';
import { EntryDialog } from './EntryDialog.tsx';
import { P, S } from './strings.ts';
import { joinNames, renameOn, reword, sameName, tagUse, wordFor, wordsOf } from './tags.ts';
import { JoinDialog, TogetherBar } from './Together.tsx';
import { useChanges } from './useChanges.ts';
import { Uses } from './Uses.tsx';

const spot = atTheTop();
type TagItem = AdminItem<'tag'>;

/** All tags in three languages, with what carries them. */
export function TagList({ isAdding, onAdded }: { isAdding: boolean; onAdded(): void }) {
  const { t, tn, lang } = useLocale();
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
  const joining = items.filter(({ id }) => chosen.includes(id)).sort((a, b) => countOf(b.id) - countOf(a.id));

  const close = () => {
    setOpened(null);
    setStranger(null);
    setIsJoining(false);
    onAdded();
  };
  const save = (name: LocalizedText) => {
    close();
    const message = t(S.created, { name: t(name) });
    if (!opened) return void run({ create: [{ kind: 'tag', data: { id: newId('tag'), name } }], change: stranger ? reword(resources, wordsOf([{ id: 'new', name: { en: stranger } }], ['new']), wordFor(name)) : [] }, message);
    void run({ change: [changeOf(opened, (data) => ({ ...data, name }), isReady ? 'published' : undefined), ...renameOn(resources, wordsOf(tags, [opened.id]), name)] }, message);
  };
  const remove = async (gone: readonly TagItem[]) => {
    const ids = gone.map(({ id }) => id);
    const carriers = new Set(ids.flatMap((id) => things.get(id) ?? [])).size;
    const name = gone.map(({ data }) => t(data.name)).join(', ');
    if (!(await confirm({ title: t(K.deleteTitle, { name }), message: tn(P.deleteTag, carriers), confirmLabel: t(K.delete), danger: true }))) return;
    close();
    setChosen(chosen.filter((id) => !ids.includes(id)));
    await run({ change: reword(resources, wordsOf(tags, ids), null), remove: gone }, t(K.deleted, { name }));
  };
  const join = async (id: string) => {
    const name = joinNames([joining.find((item) => item.id === id)!, ...joining.filter((item) => item.id !== id)].map(({ data }) => data.name));
    close();
    setChosen([]);
    await run(
      { change: [changeOf({ kind: 'tag', id }, (data) => ({ ...data, name })), ...reword(resources, wordsOf(tags, chosen), wordFor(name))], remove: joining.filter((item) => item.id !== id) },
      t(S.joined, { name: t(name) }),
    );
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
        <Button icon="trash" className="together-delete" aria-label={t(K.delete)} onClick={() => void remove(joining)}>
          {t(K.delete)}
        </Button>
      </TogetherBar>
      {(opened || isAdding || stranger) && (
        <EntryDialog
          key={opened?.id ?? stranger}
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
      {isJoining && joining.length > 1 && (
        <JoinDialog text={t(S.joinTagsText)} options={joining.map(({ id, data }) => ({ id, name: data.name, detail: tn(P.things, countOf(id)) }))} onJoin={(id) => void join(id)} onClose={close} />
      )}
    </div>
  );
}
