import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useBlocker, useLocation, useNavigate } from 'react-router';
import { useStore } from 'zustand';
import type { AdminItem, ItemKind, Status } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, cx, Dialog, IconButton, Menu, Panel, RadioCards, Toggle, useConfirm, useToast, type MenuEntry } from '@zero1/ui';
import { useWorkspace } from '../app/context.tsx';
import { editorPath } from '../app/nav.ts';
import { whereUsed } from '../app/references.ts';
import { History } from './History.tsx';
import { ItemLink } from './ItemLink.tsx';
import { P, S } from './strings.ts';
import type { Draft } from './useDraft.ts';
import { useRemove } from './useRemove.tsx';

export interface ItemPageProps<K extends ItemKind> {
  draft: Draft<K>;
  title: string;
  /** The path of the list it belongs to. */
  back: string;
  children: ReactNode;
  /** More panels in the narrow column. */
  aside?: ReactNode;
  /** More buttons in the head. */
  actions?: ReactNode;
  /** More entries for the menu, such as "Duplicate". */
  menu?: readonly MenuEntry[];
  /** Replaces the usual question before deleting, for items that something else lives in, such as a world with games. */
  onDelete?: () => void;
  /** Asks whether everybody gets it, or only the packs that contain it. For content, not for structure. */
  askCore?: boolean;
  className?: string;
}

/**
 * The page of one item: saving, who sees it, earlier versions, where it is used, and
 * deleting. The fields are the children.
 */
export function ItemPage<K extends ItemKind>({ draft, title, back, children, aside, actions, menu = [], onDelete, askCore = false, className }: ItemPageProps<K>) {
  const { t } = useLocale();
  const navigate = useNavigate();
  const toast = useToast();
  const remove = useRemove();
  const [history, setHistory] = useState(false);
  const { saved, isDirty, kind, id } = draft;

  const save = async () => {
    if (await draft.save()) toast.success(t(S.saved));
  };
  useSaveKey(isDirty && !draft.isSaving, save);
  const leaving = useLeaveGuard(isDirty);

  // A new item gets its own address once it is saved.
  const path = editorPath(kind, id);
  const { pathname } = useLocation();
  useEffect(() => {
    if (saved && !isDirty && pathname !== path) void navigate(path, { replace: true });
  }, [saved === undefined, isDirty, path, pathname, navigate]);

  return (
    <div className={cx('item-page', className)}>
      <header className="item-head">
        <IconButton icon="back" label={t(S.back)} onClick={() => void navigate(back)} />
        <div>
          <h1>{title}</h1>
          <p>{!saved || isDirty ? t(S.notSaved) : t(S.saved)}</p>
        </div>
        <div className="page-actions">
          {actions}
          {(saved || menu.length > 0) && (
            <Menu
              label={t(S.more)}
              align="end"
              trigger={<IconButton icon="more" label={t(S.more)} variant="secondary" />}
              entries={[
                ...menu,
                saved && { label: t(S.history), icon: 'history', onSelect: () => setHistory(true) },
                saved && 'line',
                saved && {
                  label: t(S.delete),
                  icon: 'trash',
                  danger: true,
                  onSelect: async () => {
                    if (onDelete) return onDelete();
                    if (!(await remove(saved as AdminItem))) return;
                    leaving.allow();
                    void navigate(back);
                  },
                },
              ]}
            />
          )}
          <Button variant="primary" icon="save" aria-keyshortcuts="Control+S" title="Ctrl+S" disabled={!isDirty} loading={draft.isSaving} onClick={() => void save()}>
            {t(S.save)}
          </Button>
        </div>
      </header>
      <div className="item-columns">
        <div className="item-main">{children}</div>
        <aside className="item-side">
          <Panel title={t(S.visibility)}>
            <StatusField value={draft.status} onChange={draft.setStatus} />
            {askCore && <Toggle row label={t(S.inCore)} help={t(S.inCoreHelp)} checked={draft.inCore} onChange={draft.setInCore} />}
          </Panel>
          {aside}
          {saved && <UsedPanel kind={kind} id={id} />}
        </aside>
      </div>

      <History kind={kind} id={id} open={history} onClose={() => setHistory(false)} onRestored={draft.reset} />
      <Dialog
        open={draft.conflict}
        onClose={() => void draft.resolve('theirs')}
        dismissible={false}
        size="sm"
        icon="warning"
        tone="yellow"
        title={t(S.conflictTitle)}
        description={t(S.conflictText, { who: saved?.updatedBy ?? '' })}
        footer={
          <>
            <Button onClick={() => void draft.resolve('theirs')}>{t(S.keepTheirs)}</Button>
            <Button variant="primary" onClick={() => void draft.resolve('mine')}>
              {t(S.keepMine)}
            </Button>
          </>
        }
      />
    </div>
  );
}

const STATES: readonly Status[] = ['draft', 'published', 'hidden'];
const HELP = { draft: S.draftHelp, published: S.publishedHelp, hidden: S.hiddenHelp };

export function StatusField({ value, onChange }: { value: Status; onChange(status: Status): void }) {
  const { t } = useLocale();
  return <RadioCards label={t(S.status)} hideLabel value={value} onChange={onChange} options={STATES.map((status) => ({ value: status, label: t(S[status]), description: t(HELP[status]) }))} />;
}

const FIRST = 5;
/** Every item that mentions this one, so changes have no surprises. */
function UsedPanel({ kind, id }: { kind: ItemKind; id: string }) {
  const { t, tn } = useLocale();
  const workspace = useWorkspace();
  const { items } = useStore(workspace);
  const users = useMemo(() => whereUsed({ items }, workspace.engines, kind, id), [items, workspace, kind, id]);
  const [all, setAll] = useState(false);
  return (
    <Panel title={t(S.usedIn)}>
      {users.length === 0 ? (
        <p className="quiet">{t(S.notUsed)}</p>
      ) : (
        <ul className="item-links">
          {(all ? users : users.slice(0, FIRST)).map((item) => (
            <li key={`${item.kind}:${item.id}`}>
              <ItemLink item={item} />
            </li>
          ))}
        </ul>
      )}
      {!all && users.length > FIRST && (
        <Button size="sm" onClick={() => setAll(true)}>
          {t(S.showAll)} ({tn(P.more, users.length - FIRST)})
        </Button>
      )}
    </Panel>
  );
}

/** Ctrl+S, or Command+S on a Mac. */
export function useSaveKey(isOn: boolean, save: () => unknown) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return;
      event.preventDefault();
      if (isOn) save();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
}

/** Asks before unsaved changes are lost, inside the portal and when the window closes. */
export function useLeaveGuard(isDirty: boolean) {
  const { t } = useLocale();
  const confirm = useConfirm();
  const [free] = useState({ current: false });
  const blocker = useBlocker(({ currentLocation, nextLocation }) => isDirty && !free.current && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    void confirm({ title: t(S.leaveTitle), message: t(S.leaveText), confirmLabel: t(S.leave), cancelLabel: t(S.stay), danger: true }).then((yes) => (yes ? blocker.proceed() : blocker.reset()));
  }, [blocker.state]);
  useEffect(() => {
    if (!isDirty) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [isDirty]);
  return {
    /** Leaves without a question, for example after deleting. */
    allow: () => {
      free.current = true;
    },
  };
}
