import { useCallback, useDeferredValue, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  checkStory,
  insertScenes,
  LANG_INFO,
  LANGS,
  moveScene,
  placeBeside,
  removeScene,
  storyMap,
  waysOf,
  withSnapshots,
  type Activity,
  type Lang,
  type Mission,
  type Status,
  type StoryIssue,
  type StoryPlace,
} from '@zero1/core';
import { LibraryProvider, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { storyLang } from '@zero1/player';
import { Button, Segmented } from '@zero1/ui';
import { ActivityPicker, type ActivityGroup } from '../ActivityPicker.tsx';
import { useAutosave } from '../autosave.ts';
import { Bar, type BarIssue } from '../editor/Bar.tsx';
import { useKeys } from '../editor/useKeys.ts';
import { useRoom } from '../editor/useRoom.ts';
import { useHistory } from '../history.ts';
import { useResourcePicker } from '../library/ResourcePicker.tsx';
import { Board } from './Board.tsx';
import { StoryContext, useSceneName, useStory, type Focus, type Telling } from './context.ts';
import { Desk } from './Desk.tsx';
import { helpAt } from './moves.ts';
import { TryStory } from './Stage.tsx';
import { ISSUES, S } from './strings.ts';
import '../editor/editor.css';
import './story-editor.css';

/** What the buttons of the app around the editor get to know. */
export interface StoryEditorState {
  /** As it is now, saved or not. */
  story: Mission;
  /** The scene that is open. Null is the title page. */
  sceneId: string | null;
  issues: readonly StoryIssue[];
  /** It has an end, and nothing on the way there is missing. */
  ready: boolean;
  /** Saves at once. False when that did not work. */
  flush(): Promise<boolean>;
  /** Draft, published or hidden. Not a part of undo. */
  setStatus(status: Status): void;
}

export interface StoryEditorProps {
  story: Mission;
  /** The scene that is open at first, for coming back to where one was. */
  openAt?: string | null;
  /** Called a moment after every change, one call at a time. */
  onSave(story: Mission): Promise<unknown>;
  onBack(origin: Element): void;
  /** The games that can be used, such as "My games" and "From the worlds". */
  groups: readonly ActivityGroup[];
  /** The last buttons of the bar. */
  actions?(state: StoryEditorState): ReactNode;
  /** Buttons below a game, for example to change it. */
  gameActions?(activity: Activity, state: StoryEditorState): ReactNode;
  /** Further fields about the whole story, for example the world it belongs to. */
  about?(story: Mission, change: Telling['change']): ReactNode;
}

/** Write a story: a map of its scenes on one side, and the open scene with its stage on the other. */
export function StoryEditor(props: StoryEditorProps) {
  const { story: initial } = props;
  const shared = useLibrary();
  const { revision } = shared;
  // Pictures that the library no longer has live on inside the story.
  const library = useMemo(() => withSnapshots(shared, initial.snapshots.filter(({ id }) => !shared.resource(id))), [shared, revision, initial]);
  return (
    <LibraryProvider library={library}>
      <Workshop {...props} />
    </LibraryProvider>
  );
}

function Workshop({ story: initial, openAt = null, onSave, onBack, groups, actions, gameActions, about }: StoryEditorProps) {
  const { t, lang: ownLang } = useLocale();
  const library = useLibrary();
  const room = useRoom();
  const history = useHistory(initial);
  const { change, value } = history;
  const [status, setStatus] = useState(initial.status);
  const story = useMemo(() => (value === initial && status === initial.status ? initial : { ...value, status }), [value, status, initial]);
  const save = useAutosave(story, onSave);
  const [lang, setLang] = useState<Lang>(() => storyLang(initial, ownLang));
  const [opened, setOpened] = useState<{ id: string | null; line: number; isDesk: boolean }>({ id: openAt, line: 0, isDesk: openAt !== null });
  const [trying, setTrying] = useState<{ startAt: string | null } | null>(null);
  const [message, setMessage] = useState('');
  const focus = useRef<Focus>(null);
  const { pick, picker } = useResourcePicker();
  const games = useGamePicker(groups);

  const mine = useMemo(() => new Map(groups.flatMap(({ activities }) => activities.map((activity) => [activity.id, activity]))), [groups]);
  const activityOf = useCallback((id: string) => mine.get(id) ?? library.activity(id), [mine, library]);
  const map = useMemo(() => storyMap(story), [story]);
  const checked = useDeferredValue(story);
  const issues = useMemo(() => checkStory(checked, (id) => activityOf(id) !== undefined), [checked, activityOf]);
  // Undo can take away the scene that is open.
  const selected = story.scenes.some(({ id }) => id === opened.id) ? opened.id : null;

  const select = useCallback((id: string | null, wants: Focus = null) => {
    focus.current = wants;
    // On a phone only one of them is there: the map with its cards, or the open scene.
    setOpened((before) => ({ id, line: before.id === id ? before.line : 0, isDesk: wants !== 'card' }));
  }, []);
  const setLine = useCallback((line: number) => setOpened((before) => ({ ...before, line })), []);
  const takeFocus = useCallback<Telling['takeFocus']>((what) => {
    if (focus.current !== what) return false;
    focus.current = null;
    return true;
  }, []);
  const telling: Telling = { story, change, lang, setLang, map, issues, selected, select, line: opened.line, setLine, takeFocus, activityOf, pick, pickGames: games.pick, tryFrom: (startAt) => setTrying({ startAt }) };
  useKeys(history, save, trying !== null);

  const state: StoryEditorState = { story, sceneId: selected, issues, ready: !issues.some(({ level }) => level === 'error'), flush: save.flush, setStatus };
  const isNarrow = room === 'narrow';
  return (
    <StoryContext value={telling}>
      <Parts
        room={room}
        showsBoard={!isNarrow || !opened.isDesk}
        showsDesk={!isNarrow || opened.isDesk}
        onCloseDesk={isNarrow ? () => select(selected, 'card') : undefined}
        gameActions={gameActions && ((activity) => gameActions(activity, state))}
        about={about?.(story, change)}
        say={setMessage}
        bar={(solve) => (
          <Bar
            title={story.title}
            onTitle={(title) => change((now) => ({ ...now, title: { ...now.title, [lang]: title } }), `title:${lang}`)}
            noTitle={t(S.noTitle)}
            lang={lang}
            tools={<Segmented hideLabel size="sm" label={t(S.language)} value={lang} onChange={setLang} options={LANGS.map((one) => ({ value: one, label: LANG_INFO[one].shortName }))} />}
            issues={issues.map(solve)}
            ready={t(S.ready)}
            notReady={t(S.notReady)}
            history={history}
            save={save.state}
            onSaveAgain={() => void save.flush()}
            onTry={() => setTrying({ startAt: null })}
            onBack={onBack}
          >
            {actions?.(state)}
          </Bar>
        )}
      />
      {picker}
      {games.picker}
      {trying && <TryStory startAt={trying.startAt} onClose={() => setTrying(null)} />}
      <span className="sr-only" role="status">
        {message}
      </span>
    </StoryContext>
  );
}

/** Where something can be put right: in the words, on the map, or in the open scene. */
const WHERE: Record<StoryIssue['code'], Focus> = { silent: 'words', untranslated: 'words', untitled: 'words', open: 'card', circle: 'card', unreached: 'card', 'no-game': null };

interface PartsProps {
  room: ReturnType<typeof useRoom>;
  showsBoard: boolean;
  showsDesk: boolean;
  onCloseDesk?(): void;
  bar(solve: (issue: StoryIssue) => BarIssue): ReactNode;
  gameActions?(activity: Activity): ReactNode;
  about?: ReactNode;
  /** Tells people who listen what has changed on the map. */
  say(message: string): void;
}

/** The table with everything on it. It knows the story, so its parts can change it. */
function Parts({ room, showsBoard, showsDesk, onCloseDesk, bar, gameActions, about, say }: PartsProps) {
  const { story, change, selected, select, setLang } = useStory();
  const { t } = useLocale();
  const nameOf = useSceneName();
  const sceneOf = (id: string | null) => story.scenes.find((scene) => scene.id === id);

  const onShift = (step: -1 | 1) => {
    const place = selected && placeBeside(story, selected, step);
    if (!place) return;
    change((now) => moveScene(now, selected, place));
    say(t(S.movedTo, { name: nameOf(sceneOf(selected)) }));
    if (showsBoard) select(selected, 'card');
  };
  const onRemove = (id: string) => {
    const scene = sceneOf(id);
    if (!scene || removeScene(story, id) === story) return;
    change((now) => removeScene(now, id));
    say(t(S.removed, { name: nameOf(scene) }));
    // What followed takes its place. After the last one it is the scene before.
    const after = scene.type !== 'ending' && scene.next !== id ? scene.next : null;
    const before = story.scenes.find((other) => other.id !== id && waysOf(other).some(({ to }) => to === id));
    select(after ?? before?.id ?? null, 'card');
  };
  const onHelp = (gameId: string) => {
    const place: StoryPlace = { from: gameId, way: 'hard' };
    const helper = helpAt(story, place);
    change((now) => insertScenes(now, place, [helper]));
    select(helper.id, 'words');
  };
  const solve = (issue: StoryIssue): BarIssue => ({
    level: issue.level,
    message: t(ISSUES[issue.code], { ...(issue.sceneId && { name: nameOf(sceneOf(issue.sceneId)) }), ...(issue.lang && { language: LANG_INFO[issue.lang].nativeName }) }),
    solution: (onStart) => (
      <Button
        size="sm"
        onClick={() => {
          onStart();
          if (issue.lang) setLang(issue.lang);
          select(issue.sceneId, WHERE[issue.code]);
        }}
      >
        {t(S.show)}
      </Button>
    ),
  });
  return (
    <div className="ed st" data-room={room}>
      {bar(solve)}
      {showsBoard && <Board onShift={onShift} onRemove={onRemove} roomy={room !== 'narrow'} />}
      {showsDesk && <Desk onShift={onShift} onRemove={onRemove} onHelp={onHelp} onClose={onCloseDesk} gameActions={gameActions} about={about} />}
    </div>
  );
}

/** Asks for games: `const ids = await pick()`. Null when nothing was chosen. */
function useGamePicker(groups: readonly ActivityGroup[]): { pick(single?: boolean): Promise<string[] | null>; picker: ReactNode } {
  const [request, setRequest] = useState<{ single: boolean; answer(ids: string[] | null): void } | null>(null);
  const [open, setOpen] = useState(false);
  const pick = useCallback(
    (single = false) =>
      new Promise<string[] | null>((answer) => {
        setRequest({ single, answer });
        setOpen(true);
      }),
    [],
  );
  const answer = (ids: string[] | null) => {
    request?.answer(ids);
    setOpen(false);
  };
  return { pick, picker: request && <ActivityPicker open={open} single={request.single} groups={groups} onClose={() => answer(null)} onPick={answer} /> };
}
