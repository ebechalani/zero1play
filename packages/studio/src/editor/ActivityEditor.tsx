import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { checkActivity, hasText, slotsIn, withSnapshots, type Activity, type ConfigIssue, type Difficulty, type Lang, type Resource, type ResourceKind, type SlotSpec, type Status } from '@zero1/core';
import { LibraryProvider, Picture, useLibrary, type ContentEditorProps } from '@zero1/engine-sdk';
import { loadEngineView } from '@zero1/engines/views.ts';
import { useAudio } from '@zero1/audio';
import { useLocale } from '@zero1/i18n';
import { langFor } from '@zero1/player';
import { Button, Dialog, EmptyState, IconButton, Tabs, useToast, type Tab } from '@zero1/ui';
import { arrivals } from '../arrivals.ts';
import { useStudio, useStudioNotes } from '../host.tsx';
import { ResourceBrowser } from '../library/ResourceBrowser.tsx';
import { ResourceDetails } from '../library/ResourceDetails.tsx';
import { useResourcePicker } from '../library/ResourcePicker.tsx';
import { useLibrarySearch } from '../library/useLibrarySearch.ts';
import { useWork, type Work } from '../work.ts';
import { Bar } from './Bar.tsx';
import { EditorContext, useEditor, type Editing } from './context.ts';
import { openDraft, placeAt, slotFor, slotOf, withContent, withPictures } from './draft.ts';
import { usePictureDrag, type Flight, type PictureDrag } from './dragging.tsx';
import { GamePanel } from './GamePanel.tsx';
import { Games } from './Games.tsx';
import { GapsDialog, type Gap } from './Gaps.tsx';
import { GoalsPanel } from './GoalsPanel.tsx';
import { Preview, TryOut } from './Preview.tsx';
import { RulesPanel } from './RulesPanel.tsx';
import { ScenePanel } from './ScenePanel.tsx';
import { Solution } from './Solution.tsx';
import { S } from './strings.ts';
import { accepts, Tray } from './Tray.tsx';
import { useKeys } from './useKeys.ts';
import { useRoom } from './useRoom.ts';
import { WordsPanel } from './WordsPanel.tsx';
import './editor.css';

/** What the buttons of the app around the editor get to know. */
export interface EditorState {
  /** As it is now, saved or not. */
  activity: Activity;
  issues: readonly ConfigIssue[];
  /** Nothing keeps children from playing it. */
  ready: boolean;
  /** Saves at once, and ends a recording that is still going on. False when that did not work. */
  flush(): Promise<boolean>;
  /** Draft, published or hidden. Not a part of undo. */
  setStatus(status: Status): void;
}

export interface EditorPanel {
  id: string;
  label: string;
  icon: Tab['icon'];
  render(activity: Activity, change: Editing['change']): ReactNode;
}

export interface ActivityEditorProps {
  activity: Activity;
  /** Called a moment after every change, one call at a time. */
  onSave(activity: Activity): Promise<unknown>;
  onBack(origin: Element): void;
  /** Opens a new activity that was made from the pictures of this one. */
  onAnother?(activity: Activity): void;
  /** What can be done with the finished activity: the last buttons of the bar. */
  actions?(state: EditorState): ReactNode;
  /** Further panels, for example the place of an activity in a world. */
  panels?: readonly EditorPanel[];
}

/** The studio: pictures on one side, settings on the other, and the real game in the middle. */
export function ActivityEditor(props: ActivityEditorProps) {
  const { activity: initial, onSave, onBack } = props;
  const { engines } = useStudio();
  const { t, lang: ownLang } = useLocale();
  const shared = useLibrary();
  const { revision } = shared;
  const work = useWork(initial, onSave);
  const activity = work.value;
  const opened = useMemo(() => openDraft(activity, engines), [activity, engines]);
  // Pictures that the library no longer has live on inside the activity.
  const library = useMemo(() => withSnapshots(shared, initial.snapshots.filter(({ id }) => !shared.resource(id))), [shared, revision, initial]);

  if (!opened.draft) {
    return (
      <EmptyState
        className="ed-closed"
        title={t(opened.issue.message)}
        action={
          <Button variant="primary" icon="back" onClick={(event) => onBack(event.currentTarget)}>
            {t(S.back)}
          </Button>
        }
      />
    );
  }
  return (
    <LibraryProvider library={library}>
      <Desk {...props} draft={opened.draft} library={library} work={work} ownLang={ownLang} />
    </LibraryProvider>
  );
}

interface DeskProps extends ActivityEditorProps {
  draft: NonNullable<ReturnType<typeof openDraft>['draft']>;
  library: Editing['library'];
  work: Work<Activity>;
  ownLang: Lang;
}

function Desk({ draft, library, work, ownLang, onBack, onAnother, actions, panels = [] }: DeskProps) {
  const { history, flush, setStatus } = work;
  const { engines, notes } = useStudio();
  const { t } = useLocale();
  const toast = useToast();
  const { activity, engine, config } = draft;
  const [lang, setLang] = useState<Lang>(() => langFor(activity, ownLang));
  const [level, setLevel] = useState<Difficulty>(activity.difficulty);
  const slots = slotsIn(engine, config);
  const [wantedSlot, setSlotId] = useState('');
  const slotId = (slots.find(({ id }) => id === wantedSlot) ?? slots[0])?.id ?? '';
  const [gaps, setGaps] = useState<Gap[] | null>(null);
  const [trying, setTrying] = useState(false);
  const { pick, picker } = useResourcePicker();
  const root = useRef<HTMLDivElement>(null);
  const room = useRoom();

  const checked = useDeferredValue(activity);
  const { revision } = library;
  const issues = useMemo(() => checkActivity({ ...checked, snapshots: [] }, library, engines), [checked, library, revision, engines]);

  const { change: remember } = history;
  const latest = useRef({ draft, library });
  latest.current = { draft, library };
  const change = useCallback<Editing['change']>((next, kind) => remember(next, kind), [remember]);
  const setConfig = useCallback<Editing['setConfig']>((next, kind) => remember((now) => withContent({ ...latest.current.draft, activity: now }, next), kind), [remember]);
  const setPictures = useCallback<Editing['setPictures']>(
    (slot, ids, kind) => {
      remember((now) => {
        const current = openDraft(now, engines).draft;
        return current ? withPictures(current, slot, ids, latest.current.library) : now;
      }, kind);
      void notes.touch(ids.filter((id) => !slot.get(latest.current.draft.config).includes(id))).catch(() => {});
    },
    [remember, engines, notes],
  );
  const editing: Editing = { ...draft, library, change, setConfig, setPictures, lang, setLang, level, setLevel, slotId, setSlotId, issues, pick, complete: setGaps };

  /** Uses a picture of the library: in the game, or as its scene. Using it again gives it up. */
  const use = (resource: Resource, at?: { slot: SlotSpec<any>; index: number }) => {
    if (resource.kind === 'background') return change((now) => ({ ...now, scene: { ...now.scene, backgroundId: resource.id, themeId: null } }));
    const active = slotOf(engine, slotId);
    if (!at && active?.get(config).includes(resource.id)) return setPictures(active, active.get(config).filter((id) => id !== resource.id));
    const slot = at?.slot ?? slotFor(draft, resource, slotId);
    if (!slot) {
      if (resource.kind === 'character') return change((now) => ({ ...now, scene: { ...now.scene, characterId: resource.id } }));
      const known = slots.some(({ kinds }) => kinds.includes(resource.kind));
      return toast.info(t(known ? S.slotFull : S.doesNotFit));
    }
    const ids = slot.get(config);
    if (slot.max === 1) return setPictures(slot, [resource.id]);
    setPictures(slot, placeAt(ids, [resource.id], at?.index ?? ids.length));
  };
  const drop = (flight: Flight) => {
    const { resource, from, over } = flight;
    if (over === 'stage') {
      if (resource.kind === 'background') use(resource);
      else if (resource.kind === 'character') change((now) => ({ ...now, scene: { ...now.scene, characterId: resource.id } }));
      // Dropped into the game itself instead of the tray.
      else if (!from && !slots.some((slot) => slot.get(config).includes(resource.id))) use(resource);
      return;
    }
    const source = from && slotOf(engine, from.slotId);
    if (!over) {
      // Dragged off the table: it is no longer wanted.
      if (source) setPictures(source, source.get(config).filter((id) => id !== resource.id));
      return;
    }
    const slot = slotOf(engine, over.slotId)!;
    if (!accepts(slot, slot.get(config), flight)) return void toast.info(t(slot.kinds.includes(resource.kind) ? S.slotFull : S.doesNotFit));
    if (source && source.id !== slot.id) {
      // Two slots change in one step.
      return change((now) => {
        const before = openDraft(now, engines).draft!;
        const taken = openDraft(withPictures(before, source, source.get(before.config).filter((id) => id !== resource.id), library), engines).draft!;
        return withPictures(taken, slot, slot.max === 1 ? [resource.id] : placeAt(slot.get(taken.config), [resource.id], over.index), library);
      });
    }
    use(resource, { slot, index: over.index });
  };
  const drag = usePictureDrag(root, drop);

  useKeys(history, work, trying);

  const ready = !issues.some((issue) => issue.level === 'error');
  const state: EditorState = { activity, issues, ready, flush, setStatus };
  const overStage = drag.flight?.over === 'stage' && !drag.flight.from;
  const target = !overStage ? null : ['background', 'character'].includes(drag.flight!.resource.kind) ? 'scene' : 'game';
  const View = useContentEditor(engine.id);
  // Sums and planets come without pictures, and then nothing lies on the table.
  const table = (slots.length > 0 || View) && (
    <>
      <h2 className="sr-only">{t(S.content)}</h2>
      {slots.length > 0 && <Tray drag={drag} wide={room === 'wide'} />}
      {View && <Content View={View} />}
    </>
  );
  return (
    <EditorContext value={editing}>
      <div ref={root} className="ed" data-room={room}>
        <Bar
          title={activity.title}
          onTitle={(title) => change((now) => ({ ...now, title: { ...now.title, [lang]: title } }), `title:${lang}`)}
          noTitle={t(S.noTitle)}
          lang={lang}
          issues={issues.map((issue) => ({ level: issue.level, message: issue.message, solution: (onStart) => <Solution issue={issue} size="sm" onStart={onStart} /> }))}
          ready={t(S.ready)}
          notReady={t(S.toFixText)}
          canTry={ready}
          history={history}
          save={work.state}
          onSaveAgain={() => void flush()}
          // The game would be heard in a recording that goes on.
          onTry={() => arrivals.finishThen(() => setTrying(true))}
          onBack={onBack}
        >
          {actions?.(state)}
        </Bar>
        {room === 'wide' && <Shelf drag={drag} onUse={use} onAnother={onAnother} />}
        <div className="ed-middle">
          <Preview target={target} small={room === 'narrow'} />
          {room !== 'narrow' && table && <div className="ed-table" data-written={slots.length === 0 || undefined}>{table}</div>}
        </div>
        <Panels extra={panels} table={room === 'narrow' ? table : null} onAnother={room === 'wide' ? undefined : onAnother} withGames={room !== 'wide'} />
      </div>
      {drag.ghost}
      {picker}
      <GapsDialog gaps={gaps} onClose={() => setGaps(null)} />
      {trying && <TryOut activity={activity} onClose={() => setTrying(false)} />}
    </EditorContext>
  );
}

/** The side with everything a game can be made of. */
function Shelf({ drag, onUse, onAnother }: { drag: PictureDrag; onUse(resource: Resource): void; onAnother?(activity: Activity): void }) {
  const { engine, config, activity, slotId } = useEditor();
  const { t } = useLocale();
  const [tab, setTab] = useState<'pictures' | 'games'>('pictures');
  // A new list only when it says something else: the search begins again with each one.
  const wanted = [...new Set([...slotsIn(engine, config).flatMap((slot) => slot.kinds), 'background', 'character'])].join();
  const kinds = useMemo(() => wanted.split(',') as ResourceKind[], [wanted]);
  const state = useLibrarySearch(kinds);
  const [touched, setTouched] = useState<string | null>(null);
  const slot = slotOf(engine, slotId);
  const chosen: string[] = slot?.get(config) ?? [];
  const { backgroundId, characterId } = activity.scene;
  return (
    <aside className="ed-shelf" aria-label={t(S.resources)}>
      <h2 className="sr-only">{t(S.resources)}</h2>
      <Tabs
        label={t(S.resources)}
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'pictures', label: t(S.pictures), icon: 'image' },
          { id: 'games', label: t(S.games), icon: 'template' },
        ]}
      >
        {tab === 'games' ? (
          <Games onAnother={onAnother} />
        ) : (
          <>
            <ResourceBrowser
              state={state}
              layout="narrow"
              chosen={chosen}
              marked={[backgroundId, characterId]}
              onChoose={(resource) => {
                setTouched(resource.id);
                onUse(resource);
              }}
              onPointerDown={(event, resource) => drag.start(event, resource)}
            />
            <Touched id={touched} />
          </>
        )}
      </Tabs>
    </aside>
  );
}

/** The last picture that was touched: its name, how it sounds, and more about it. */
function Touched({ id }: { id: string | null }) {
  const { library, lang } = useEditor();
  const { notes } = useStudio();
  const { t, spoken } = useLocale();
  const audio = useAudio();
  const [open, setOpen] = useState(false);
  const favorite = useStudioNotes((state) => (id ? (state.notes.get(id)?.favorite ?? false) : false));
  const resource = id ? library.resource(id) : undefined;
  if (!resource) return null;
  return (
    <div className="ed-touched">
      <span>
        <Picture resource={resource} still alt="" />
      </span>
      <strong lang={hasText(resource.name, lang) ? lang : undefined}>{hasText(resource.name, lang) ? resource.name[lang] : t(resource.name)}</strong>
      {hasText(resource.name, lang) && <IconButton icon="sound" size="sm" label={t(S.listen)} onClick={() => void audio.say(spoken({ [lang]: resource.name[lang] }), lang)} />}
      <IconButton icon={favorite ? 'heart' : 'heart-outline'} size="sm" className="lib-heart" pressed={favorite} label={t(S.aboutPicture)} onClick={() => void notes.toggleFavorite(resource.id).catch(() => {})} />
      <IconButton icon="info" size="sm" label={t(S.aboutPicture)} onClick={() => setOpen(true)} />
      <Dialog open={open} onClose={() => setOpen(false)} size="sm" title={t(S.aboutPicture)}>
        <ResourceDetails resource={resource} />
      </Dialog>
    </div>
  );
}

/** What an engine wants to know beyond a list of pictures: baskets, pairs, the map of a robot. */
function useContentEditor(engineId: string): ComponentType<ContentEditorProps> | null {
  const [editor, setEditor] = useState<{ engineId: string; View: ComponentType<ContentEditorProps> } | null>(null);
  useEffect(() => {
    let gone = false;
    loadEngineView(engineId)
      .then(({ ContentEditor }) => !gone && setEditor(ContentEditor ? { engineId, View: ContentEditor } : null))
      .catch((error: unknown) => console.error('The content of this game cannot be edited here.', error));
    return () => {
      gone = true;
    };
  }, [engineId]);
  return editor?.engineId === engineId ? editor.View : null;
}

function Content({ View }: { View: ComponentType<ContentEditorProps> }) {
  const { config, setConfig, library, lang, level, pick } = useEditor();
  const { lang: ownLang, t } = useLocale();
  return (
    <section className="ed-content" aria-label={t(S.content)}>
      <View config={config} onChange={(next, kind) => setConfig(next, kind && `content:${kind}`)} library={library} lang={ownLang} contentLang={lang} difficulty={level} pick={pick} />
    </section>
  );
}

function Panels({ extra, table, withGames, onAnother }: { extra: readonly EditorPanel[]; table: ReactNode; withGames: boolean; onAnother?(activity: Activity): void }) {
  const { activity, engine, config, change } = useEditor();
  const { t } = useLocale();
  // Nobody has chosen yet: the first one, also when the pictures come a moment later.
  const [tab, setTab] = useState('');
  const own = [
    // Questions of a teacher are no pictures.
    ...(table ? [slotsIn(engine, config).length > 0 ? { id: 'pictures', label: t(S.pictures), icon: 'image' as const } : { id: 'pictures', label: t(S.contentTab), icon: 'edit' as const }] : []),
    { id: 'game', label: t(S.game), icon: 'sliders' as const },
    { id: 'words', label: t(S.words), icon: 'text-size' as const },
    { id: 'scene', label: t(S.scene), icon: 'background' as const },
    { id: 'rules', label: t(S.rules), icon: 'timer' as const },
    { id: 'goals', label: t(S.goals), icon: 'curriculum' as const },
  ];
  const tabs = [...own, ...extra.map(({ id, label, icon }) => ({ id, label, icon }))];
  const current = tabs.some(({ id }) => id === tab) ? tab : tabs[0].id;
  const more = extra.find(({ id }) => id === current);
  return (
    <aside className="ed-panels" aria-label={t(S.options)}>
      <h2 className="sr-only">{t(S.options)}</h2>
      <Tabs label={t(S.options)} value={current} onChange={setTab} tabs={tabs}>
        <div className="ed-panel" key={current}>
          {current === 'pictures' && table}
          {current === 'game' && <GamePanel />}
          {current === 'game' && withGames && (
            <section className="ed-more-games">
              <h3>{t(S.otherGames)}</h3>
              <Games onAnother={onAnother} />
            </section>
          )}
          {current === 'words' && <WordsPanel />}
          {current === 'scene' && <ScenePanel />}
          {current === 'rules' && <RulesPanel />}
          {current === 'goals' && <GoalsPanel />}
          {more?.render(activity, change)}
        </div>
      </Tabs>
    </aside>
  );
}
