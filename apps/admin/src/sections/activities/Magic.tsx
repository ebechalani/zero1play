import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Icon, Mascot } from '@zero1/art';
import { ideasToActivities, ideasToSequence, newId, nowIso, PICTURE_KINDS, runMagic, type MagicMissing } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ActivityCover, engineIcon } from '@zero1/player';
import { GapFields, notesFrom, ResourcePicker, type Gap } from '@zero1/studio';
import { Button, EmptyState, IconButton, Panel, useToast } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { useAttempt } from '../../app/errors.ts';
import { editorPath } from '../../app/nav.ts';
import { PicturesField } from '../../parts/PictureField.tsx';
import { S as K } from '../../parts/strings.ts';
import { S as SETS } from '../collections/strings.ts';
import { atTheTop, useFromTop } from '../library/shelf.ts';
import { P as LP, S as L } from '../library/strings.ts';
import { shelf } from './Activities.tsx';
import { withFacts } from './facts.tsx';
import { EVERYTHING } from './find.ts';
import { nextOrder } from './path.ts';
import { P, S } from './strings.ts';
import { useChangeItems } from './together.ts';
import { WorldField } from './WorldField.tsx';

/** No game needs more pictures at once. */
const MOST = 24;
/** So many games are chosen before somebody has chosen. The best ones come first. */
const PROPOSED = 3;
/** Pictures whose missing facts are asked for at once. */
const ASKED = 6;
const NOTHING: ReturnType<typeof runMagic> = { ideas: [], missing: [], failed: [] };

/** Pictures come first here: everything they can become, made in one go. They stay in the address. */
export function Magic() {
  const { t } = useLocale();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { worlds } = useLibrary().catalog;
  const chosen = params.get('with');
  useFromTop();
  const set = (name: string, value: string) => setParams((before) => ({ ...Object.fromEntries(before), [name]: value }), { replace: true });
  const back = () => void navigate('/activities/new', { replace: true });
  if (chosen === null) return <ResourcePicker open title={S.magicText} kinds={PICTURE_KINDS} min={2} max={MOST} onPick={(ids) => set('with', ids.join())} onClose={back} />;
  const world = worlds.find(({ id }) => id === params.get('world'));
  return (
    <div className="page magic">
      <header className="page-head">
        <IconButton icon="back" label={t(K.back)} onClick={back} />
        <div>
          <h1>{t(S.magic)}</h1>
          <p>{t(S.magicText)}</p>
        </div>
      </header>
      <Panel className="magic-start">
        <PicturesField label={t(SETS.pictures)} title={S.magicText} kinds={PICTURE_KINDS} max={MOST} value={chosen.split(',').filter(Boolean)} onChange={(ids) => set('with', ids.join())} />
        <WorldField value={world?.id ?? null} onChange={(id) => set('world', id ?? '')} />
      </Panel>
      <Ideas key={chosen} pictures={chosen} worldId={world?.id ?? null} />
    </div>
  );
}

/** The games that are possible, to choose from. */
function Ideas({ pictures, worldId }: { pictures: string; worldId: string | null }) {
  const { t, tn, lang } = useLocale();
  const navigate = useNavigate();
  const library = useLibrary();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const toast = useToast();
  const { engines } = workspace;
  const { catalog, revision } = library;
  /** Null: what is proposed. */
  const [marks, setMarks] = useState<ReadonlySet<string> | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const { ideas, missing, cards } = useMemo(() => {
    const resources = pictures.split(',').flatMap((id) => library.resource(id) ?? []);
    const { ideas, missing } = resources.length < 2 ? NOTHING : runMagic({ resources, catalog, engines, lang });
    const context = { resources, catalog, engines, lang, now: nowIso(), makeId: (prefix: string) => `${prefix}-idea` };
    return { ideas, missing, cards: ideas.map((idea) => ({ idea, game: ideasToActivities([idea], context)[0] })) };
    // The revision stands for the content.
  }, [pictures, library, revision, catalog, engines, lang]);
  const marked = marks ?? new Set(ideas.slice(0, PROPOSED).map(({ id }) => id));
  const picked = ideas.filter(({ id }) => marked.has(id));
  const toggle = (id: string) => {
    const next = new Set(marked);
    if (!next.delete(id)) next.add(id);
    setMarks(next);
  };

  /** They are saved as drafts, in the order of a lesson: first recognising, then producing. */
  const make = async (asLesson: boolean) => {
    const resources = pictures.split(',').flatMap((id) => library.resource(id) ?? []);
    const { activities } = ideasToSequence(picked, { resources, catalog, engines, lang, now: nowIso(), makeId: newId });
    const first = nextOrder(library.activities(), worldId);
    setIsSaving(true);
    const saved = await attempt(() =>
      workspace.saveMany(activities.map((game, i) => ({ kind: 'activity', id: game.id, data: { ...game, origin: 'zero1', worldId, order: worldId ? first + i : 0 }, status: 'draft', inCore: true, baseVersion: null }))),
    );
    setIsSaving(false);
    if (!saved) return;
    const ids = activities.map(({ id }) => id);
    toast.success(tn(P.made, ids.length), { message: t(S.review) });
    if (asLesson) return void navigate(`/lessons/new?with=${ids.join()}`);
    if (ids.length === 1) return void navigate(editorPath('activity', ids[0]));
    // The list shows them at its beginning.
    Object.assign(shelf, { search: { ...EVERYTHING, status: 'draft', order: 'newest' }, list: atTheTop() });
    void navigate('/activities');
  };

  if (ideas.length === 0) return <EmptyState illustration={<Mascot who="one" expression="thinking" />} title={t(S.noIdeas)} text={t(S.noIdeasText)} />;
  return (
    <>
      <div className="games-count">
        <p role="status">{tn(P.possible, ideas.length)}</p>
        <Button size="sm" variant="quiet" onClick={() => setMarks(new Set(picked.length === ideas.length ? [] : ideas.map(({ id }) => id)))}>
          {t(picked.length === ideas.length ? L.chooseNone : L.chooseAll)}
        </Button>
      </div>
      <ul className="games-tiles">
        {cards.map(({ idea, game }) => (
          <li key={idea.id} className="game-tile" data-chosen={marked.has(idea.id) || undefined}>
            <label className="game-tile-card">
              {game && <ActivityCover activity={game} plain />}
              <strong>
                <span>{t(idea.title)}</span>
              </strong>
              <span className="game-tile-kind">
                <Icon name={engineIcon(idea.engineId)} />
                {t(idea.reason)}
              </span>
              <span className="game-tick">
                <input type="checkbox" className="z1-check" checked={marked.has(idea.id)} onChange={() => toggle(idea.id)} />
              </span>
            </label>
          </li>
        ))}
      </ul>
      {missing.length > 0 && <Facts key={missing.map(({ resourceId }) => resourceId).join()} missing={missing} />}
      {picked.length > 0 && (
        <div className="games-chosen" role="region" aria-label={t(L.chosenBar)}>
          <IconButton icon="close" label={t(L.chooseNone)} onClick={() => setMarks(new Set())} />
          <div role="status">
            <strong>{tn(P.chosen, picked.length)}</strong>
          </div>
          <Button icon="lesson" disabled={isSaving} onClick={() => void make(true)}>
            {t(S.makeLesson)}
          </Button>
          <Button variant="primary" loading={isSaving} onClick={() => void make(false)}>
            {tn(P.make, picked.length)}
          </Button>
        </div>
      )}
    </>
  );
}

/** A few facts that the library does not know yet, and that make more games possible. */
function Facts({ missing }: { missing: readonly MagicMissing[] }) {
  const { t, tn } = useLocale();
  const [values, setValues] = useState<Record<string, string>>({});
  const change = useChangeItems('resource', (count) => tn(LP.changed, count));
  const gaps = missing.slice(0, ASKED).map<Gap>(({ resourceId, gaps }) => ({
    resourceId,
    fields: gaps.map(({ field }) => field),
    unlocks: gaps.flatMap(({ unlocks }) => unlocks).filter((text, i, all) => all.findIndex((other) => t(other) === t(text)) === i),
  }));
  const facts = new Map(notesFrom(gaps, values).map(({ resourceId, change }) => [resourceId, change]));
  return (
    <Panel title={t(S.moreGames)} description={t(S.moreGamesText)} className="magic-facts">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void change([...facts.keys()], (item) => ({ ...item, data: withFacts(item.data, facts.get(item.id)!) }));
        }}
      >
        <GapFields gaps={gaps} values={values} onChange={setValues} />
        <Button type="submit" variant="primary" icon="save" disabled={facts.size === 0}>
          {t(K.save)}
        </Button>
      </form>
    </Panel>
  );
}
