import { useMemo, useState, type CSSProperties } from 'react';
import type { AdminItem, LocalizedText } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { WorldPicture } from '@zero1/player';
import { Button, Checkbox, Panel, SearchField, SelectField, Toggle, useConfirm } from '@zero1/ui';
import { useItems, useWorkspace } from '../../app/context.tsx';
import { ItemLink } from '../../parts/ItemLink.tsx';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { S as K } from '../../parts/strings.ts';
import { writeOver } from '../../parts/two-writers.ts';
import { matches } from '../../parts/useListTools.tsx';
import { changeOf, mustBeThere, type Change } from './changes.ts';
import { EntryDialog } from './EntryDialog.tsx';
import { P, S } from './strings.ts';
import { joinNames, lostNames } from './tags.ts';
import { JoinDialog, TogetherBar } from './Together.tsx';
import { useChanges } from './useChanges.ts';

type SkillItem = AdminItem<'skill'>;
type Game = AdminItem<'activity'>;

/** Games that practise one of these skills practise another one from now on, or none. */
const reskill = (games: readonly Game[], from: readonly string[], to: string | null): Change[] =>
  games
    .filter(({ data }) => data.skills.some((id) => from.includes(id)))
    .map((game) => changeOf(game, (data) => ({ ...data, skills: [...new Set(data.skills.flatMap((id) => (from.includes(id) ? (to ?? []) : id)))] })));

/** What children practise, world by world, with the games that practise it. */
export function SkillList({ isAdding, onAdded }: { isAdding: boolean; onAdded(): void }) {
  const { t, tn, listOf, lang } = useLocale();
  const { worlds } = useLibrary().catalog;
  const workspace = useWorkspace();
  const items = useItems('skill');
  const games = useItems('activity');
  const confirm = useConfirm();
  const { run } = useChanges();
  const [words, setWords] = useState('');
  const [chosen, setChosen] = useState<readonly string[]>([]);
  const [opened, setOpened] = useState<SkillItem | null>(null);
  const [worldId, setWorldId] = useState('');
  const [isReady, setIsReady] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  const uses = useMemo(() => {
    const all = new Map<string, Game[]>();
    for (const game of games) for (const id of new Set(game.data.skills)) all.set(id, [...(all.get(id) ?? []), game]);
    return all;
  }, [games]);
  const usesOf = (id: string) => uses.get(id) ?? [];
  const groups = useMemo(() => {
    const found = items.filter((item) => !words.trim() || matches(item as AdminItem, words)).sort((a, b) => t(a.data.name).localeCompare(t(b.data.name), lang));
    const known = new Set(worlds.map(({ id }) => id));
    return [...worlds.map((world) => ({ world, skills: found.filter(({ data }) => data.worldId === world.id) })), { world: null, skills: found.filter(({ data }) => !data.worldId || !known.has(data.worldId)) }].filter(({ skills }) => skills.length > 0);
  }, [items, words, worlds, t, lang]);
  const joining = items.filter(({ id }) => chosen.includes(id)).sort((a, b) => usesOf(b.id).length - usesOf(a.id).length);

  const close = () => {
    setOpened(null);
    setIsJoining(false);
    onAdded();
  };
  const open = (item: SkillItem) => {
    setWorldId(item.data.worldId ?? '');
    setIsReady(false);
    setOpened(item);
  };
  const save = (name: LocalizedText, id: string) => {
    const message = t(S.created, { name: t(name) });
    const world = worldId || null;
    if (!opened) return run({ create: [{ kind: 'skill', data: { id, name, worldId: world } }] }, message);
    // What was left alone stays as it is, because somebody else may have changed that meanwhile.
    const change = changeOf(opened, (data) => ({ ...data, name: writeOver(data.name, opened.data.name, name), ...(world !== (opened.data.worldId ?? null) && { worldId: world }) }), isReady ? 'published' : undefined);
    return run({ change: [change] }, message, { lost: lostNames(opened, name) });
  };
  const remove = async (gone: readonly SkillItem[]) => {
    const ids = gone.map(({ id }) => id);
    const count = new Set(ids.flatMap(usesOf)).size;
    const name = listOf(gone.map(({ data }) => t(data.name)));
    const message = (
      <>
        <p>{tn(P.deleteSkill, count)}</p>
        {count > 0 && <p>{t(S.history)}</p>}
      </>
    );
    if (!(await confirm({ title: t(K.deleteTitle, { name }), message, confirmLabel: t(K.delete), danger: true }))) return;
    close();
    setChosen(chosen.filter((id) => !ids.includes(id)));
    await run({ kinds: ['activity'], make: () => ({ change: reskill(workspace.all('activity'), ids, null), remove: gone }) }, t(K.deleted, { name }));
  };
  const join = async (id: string) => {
    const others = joining.filter((item) => item.id !== id);
    const ids = others.map((item) => item.id);
    close();
    setChosen([]);
    const make = () => {
      mustBeThere(workspace, 'skill', id);
      const name = joinNames([id, ...ids].flatMap((one) => workspace.item('skill', one)?.data.name ?? []));
      return { change: [changeOf<'skill'>({ kind: 'skill', id }, (data) => ({ ...data, name })), ...reskill(workspace.all('activity'), ids, id)], remove: others };
    };
    await run({ kinds: ['skill', 'activity'], make }, () => t(S.joined, { name: t(workspace.item('skill', id)?.data.name) }));
  };

  return (
    <div className="entries">
      <div className="list-tools">
        <SearchField label={t(S.findTag)} value={words} onChange={setWords} />
      </div>
      {groups.length === 0 && <p className="quiet">{t(K.nothingFound)}</p>}
      <div className="skill-worlds">
        {groups.map(({ world, skills }) => (
          <Panel
            key={world?.id ?? ''}
            className="skill-world"
            title={
              world ? (
                <>
                  <WorldPicture world={world} still />
                  <span>{t(world.name)}</span>
                </>
              ) : (
                t(S.noWorld)
              )
            }
          >
            <ul className="entry-list" style={{ '--color': world?.palette.primary } as CSSProperties}>
              {skills.map((item) => {
                const { id, data, status } = item;
                const name = t(data.name) || id;
                const count = usesOf(id).length;
                return (
                  <li key={id} data-chosen={chosen.includes(id) || undefined}>
                    <Checkbox label={t(S.chooseOne, { name })} hideLabel checked={chosen.includes(id)} onChange={(on) => setChosen(on ? [...chosen, id] : chosen.filter((other) => other !== id))} />
                    <button type="button" onClick={() => open(item)}>
                      <span data-own>{name}</span>
                      <span className="entry-uses" data-none={count === 0 || undefined}>
                        {count > 0 ? tn(P.games, count) : t(S.notPractised)}
                      </span>
                    </button>
                    {status !== 'published' && <StatusBadge status={status} />}
                  </li>
                );
              })}
            </ul>
          </Panel>
        ))}
      </div>
      <TogetherBar count={chosen.length} onClear={() => setChosen([])}>
        <Button variant="primary" icon="link" disabled={chosen.length < 2} onClick={() => setIsJoining(true)}>
          {t(S.join)}
        </Button>
        <Button icon="trash" className="together-delete" aria-label={t(K.delete)} onClick={() => void remove(joining)}>
          {t(K.delete)}
        </Button>
      </TogetherBar>
      {(opened || isAdding) && (
        <EntryDialog key={opened?.id} kind="skill" icon="score" title={t(opened ? S.editSkill : S.addSkill)} name={opened?.data.name ?? {}} onSave={save} onDelete={opened ? () => void remove([opened]) : undefined} onClose={close}>
          <SelectField label={t(S.world)} icon="worlds" value={worldId} onChange={setWorldId} options={[{ value: '', label: t(S.noWorld) }, ...worlds.map(({ id, name }) => ({ value: id, label: t(name) || id }))]} />
          {opened && opened.status !== 'published' && <Toggle row label={t(K.published)} help={t(K.publishedHelp)} checked={isReady} onChange={setIsReady} />}
          {opened && usesOf(opened.id).length > 0 && (
            <div className="skill-games">
              <h3>{t(S.practisedIn)}</h3>
              <ul className="item-links">
                {usesOf(opened.id).map((game) => (
                  <li key={game.id}>
                    <ItemLink item={game as AdminItem} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </EntryDialog>
      )}
      {isJoining && joining.length > 1 && (
        <JoinDialog
          text={t(S.joinSkillsText)}
          note={t(S.history)}
          options={joining.map(({ id, data }) => ({ id, name: data.name, detail: usesOf(id).length > 0 ? tn(P.games, usesOf(id).length) : t(S.notPractised) }))}
          onJoin={(id) => void join(id)}
          onClose={close}
        />
      )}
    </div>
  );
}
