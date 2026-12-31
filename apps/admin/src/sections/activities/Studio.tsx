// An editor that fills the whole window, with the saving of the portal around it: nothing is
// saved before somebody says so, and nobody writes over the work of somebody else.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import type { AdminItem, ItemData, ItemKind, Status } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { arrivals, useIsArriving } from '@zero1/studio';
import { Button, IconButton, Menu, Popover, Toggle, useToast } from '@zero1/ui';
import { Icon } from '@zero1/art';
import { useWorkspace } from '../../app/context.tsx';
import { useAttempt } from '../../app/errors.ts';
import { editorPath } from '../../app/nav.ts';
import { whereUsed } from '../../app/references.ts';
import { nameOf } from '../../app/workspace.ts';
import { ConflictDialog } from '../../parts/ConflictDialog.tsx';
import { History } from '../../parts/History.tsx';
import { ItemLink } from '../../parts/ItemLink.tsx';
import { StatusField, useLeaveGuard, useSaveKey } from '../../parts/ItemPage.tsx';
import { S as K } from '../../parts/strings.ts';
import type { Draft } from '../../parts/useDraft.ts';
import { useFresh } from '../../parts/useFresh.ts';
import { useRemove } from '../../parts/useRemove.tsx';
import { S as L } from '../library/strings.ts';
import { R } from '../releases/strings.ts';
import { FactsForAll } from './facts.tsx';
import { S } from './strings.ts';

type StudioKind = 'activity' | 'mission';

interface Desk {
  kind: StudioKind;
  id: string;
  saved: AdminItem | undefined;
  status: Status;
  setStatus(status: Status): void;
  inCore: boolean;
  setInCore(inCore: boolean): void;
  isDirty: boolean;
  isSaving: boolean;
  follow(content: ItemData<StudioKind>): void;
  save(): void;
  duplicate(): void;
  showHistory(): void;
  remove(): void;
}
const DeskContext = createContext<Desk | null>(null);

interface StudioFrameProps<K extends StudioKind> {
  draft: Draft<K>;
  /** The path of the list it belongs to. */
  back: string;
  /** A copy with an id of its own. */
  copy(content: ItemData<K>): ItemData<K>;
  /**
   * Draws the editor with this content. The editor keeps its own state, so it needs the
   * `round` as its key: it begins again when other content has to be shown.
   */
  children(content: ItemData<K>, round: number, leave: () => void): ReactNode;
}

export function StudioFrame<K extends StudioKind>({ draft, back, copy, children }: StudioFrameProps<K>) {
  const { t } = useLocale();
  const navigate = useNavigate();
  const toast = useToast();
  const remove = useRemove();
  const addDraft = useAddDraft();
  const [history, setHistory] = useState(false);
  const { kind, id, saved, status, inCore } = draft;
  // A recording that goes on is not saved either. Saving ends it and waits for it.
  const isArriving = useIsArriving();
  const [isWaiting, setIsWaiting] = useState(false);
  const isDirty = draft.isDirty || isArriving;
  const isSaving = draft.isSaving || isWaiting;
  const newestDraft = useRef(draft);
  newestDraft.current = draft;

  // What the editor began with. Its own changes come back through `follow`.
  const [start, setStart] = useState({ content: draft.data, round: 0 });
  const again = (content: ItemData<K> | undefined) => content && setStart(({ round }) => ({ content, round: round + 1 }));
  const workspace = useWorkspace();
  const newest = () => workspace.item(kind, id)?.data;

  useFresh(draft, () => again(newest()), isArriving);
  const path = editorPath(kind, id);
  // Looking at a new one and leaving again loses nothing.
  const [first] = useState({ data: draft.data, status, inCore });
  const isUntouched = !saved && !isArriving && draft.data === first.data && status === first.status && inCore === first.inCore;
  const leaving = useLeaveGuard(isDirty && !isUntouched, arrivals.drop, path);

  const save = async () => {
    setIsWaiting(true);
    await arrivals.finish();
    setIsWaiting(false);
    // Nothing was heard, and nothing else has changed.
    if (!newestDraft.current.isDirty) return;
    if (await newestDraft.current.save()) toast.success(t(K.saved), status === 'published' ? { message: t(S.nextRelease) } : undefined);
  };
  useSaveKey(isDirty && !isSaving, save);

  // Something new gets its own address once it is saved.
  useEffect(() => {
    if (saved && !draft.isDirty) void navigate(path, { replace: true });
  }, [saved === undefined, draft.isDirty, path, navigate]);

  const leave = useCallback(() => void navigate(back), [navigate, back]);
  const theirs = () => {
    void draft.resolve('theirs');
    again(newest());
  };
  const desk: Desk = {
    kind, id, status, inCore, isDirty, isSaving,
    saved: saved as AdminItem | undefined,
    setStatus: draft.setStatus,
    setInCore: draft.setInCore,
    follow: (content) => draft.change(() => content as ItemData<K>),
    save: () => void save(),
    duplicate: () => void addDraft(kind, copy(draft.data), !isDirty),
    showHistory: () => setHistory(true),
    remove: async () => {
      if (!saved || !(await remove(saved as AdminItem))) return;
      arrivals.drop();
      leaving.allow();
      leave();
    },
  };
  // The editor is large. It must not be drawn again only because something is saved.
  const editor = useMemo(() => children(start.content, start.round, leave), [children, start, leave]);

  return (
    <DeskContext value={desk}>
      <FactsForAll>
        <div className="studio">{editor}</div>
      </FactsForAll>
      <History
        kind={kind}
        id={id}
        open={history}
        onClose={() => setHistory(false)}
        onRestored={() => {
          arrivals.drop();
          draft.reset();
          again(newest());
        }}
      />
      <ConflictDialog draft={draft} onTheirs={theirs} />
    </DeskContext>
  );
}

/** Saves something new as a draft, and opens it when nothing is left behind by that. */
export function useAddDraft() {
  const { t } = useLocale();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const navigate = useNavigate();
  const toast = useToast();
  return useCallback(
    async (kind: ItemKind, data: ItemData, opens: boolean) => {
      const item = await attempt(() => workspace.save({ kind, id: data.id, data, status: 'draft', inCore: true, baseVersion: null }));
      if (!item) return;
      const path = editorPath(kind, item.id);
      const name = t(nameOf(kind, item.data)) || t(R.untitled);
      toast.success(t(S.newDraft, { name }), opens ? undefined : { action: { label: t(L.open), onAction: () => void navigate(path) }, duration: 12_000 });
      if (opens) void navigate(path);
    },
    [t, workspace, attempt, navigate, toast],
  );
}

interface StudioBarProps {
  /** What the editor shows now. */
  content: ItemData<StudioKind>;
  /** Nothing is missing. */
  isComplete: boolean;
}

/** The last buttons in the bar of an editor: who gets it, more, and saving. */
export function StudioBar({ content, isComplete }: StudioBarProps) {
  const { t } = useLocale();
  const desk = useContext(DeskContext)!;
  const { saved, isDirty, isSaving, follow } = desk;
  // The editor only hands on what somebody has changed, so just looking never makes unsaved work.
  const last = useRef(content);
  // At once: whoever waits for a recording saves as soon as the editor has it.
  useLayoutEffect(() => {
    if (last.current === content) return;
    last.current = content;
    follow(content);
  });
  return (
    <>
      <Release desk={desk} isComplete={isComplete} />
      <Menu
        label={t(K.more)}
        align="end"
        trigger={<IconButton icon="more" label={t(K.more)} />}
        entries={[
          { label: t(S.duplicate), icon: 'duplicate', onSelect: desk.duplicate },
          saved && { label: t(K.history), icon: 'history', onSelect: desk.showHistory },
          saved && 'line',
          saved && { label: t(K.delete), icon: 'trash', danger: true, onSelect: desk.remove },
        ]}
      />
      <Button variant="primary" icon={isDirty ? 'save' : 'check'} className="studio-save" aria-keyshortcuts="Control+S" title="Ctrl+S" disabled={!isDirty} loading={isSaving} onClick={desk.save}>
        {t(isDirty ? K.save : K.saved)}
      </Button>
      <span className="sr-only" role="status">
        {t(isDirty ? K.notSaved : K.saved)}
      </span>
    </>
  );
}

/** Whether it goes out with the next release, and to whom. */
function Release({ desk, isComplete }: { desk: Desk; isComplete: boolean }) {
  const { t } = useLocale();
  const { kind, id, status, setStatus, inCore, setInCore } = desk;
  const workspace = useWorkspace();
  // Looked up when the box opens: nobody else changes it in between.
  const users = () => whereUsed(workspace.getState(), workspace.engines, kind, id);
  const isStopped = status === 'published' && !isComplete;
  return (
    <Popover
      label={t(K.visibility)}
      align="end"
      className="studio-release"
      trigger={
        <button type="button" className="studio-state" data-status={status} data-stopped={isStopped || undefined}>
          {isStopped ? <Icon name="warning" /> : <span className="z1-dot" />}
          <span>{t(K[status])}</span>
          <Icon name="chevron-down" />
        </button>
      }
    >
      {() => (
        <>
          <h2>{t(K.visibility)}</h2>
          <StatusField value={status} onChange={setStatus} />
          {isStopped && (
            <p className="studio-warning" role="status">
              <Icon name="warning" />
              {t(S.stopsRelease)}
            </p>
          )}
          <Toggle row label={t(K.inCore)} help={t(K.inCoreHelp)} checked={inCore} onChange={setInCore} />
          <h2>{t(K.usedIn)}</h2>
          <Users items={users()} />
        </>
      )}
    </Popover>
  );
}

function Users({ items }: { items: readonly AdminItem[] }) {
  const { t } = useLocale();
  if (items.length === 0) return <p className="quiet">{t(K.notUsed)}</p>;
  return (
    <ul className="item-links">
      {items.map((item) => (
        <li key={`${item.kind}:${item.id}`}>
          <ItemLink item={item} />
        </li>
      ))}
    </ul>
  );
}
