import { useEffect, useState } from 'react';
import type { ItemKind, ItemRevision } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Badge, Button, Dialog, Skeleton, useToast } from '@zero1/ui';
import { useWorkspace } from '../app/context.tsx';
import { useAttempt } from '../app/errors.ts';
import { momentText } from './dates.ts';
import { StatusBadge } from './StatusBadge.tsx';
import { S } from './strings.ts';

export interface HistoryProps {
  kind: ItemKind;
  id: string;
  open: boolean;
  onClose(): void;
  /** After an earlier version was brought back. */
  onRestored(): void;
}

/** Every saved version of an item, newest first. */
export function History({ kind, id, open, onClose, onRestored }: HistoryProps) {
  const { t, lang, n } = useLocale();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const toast = useToast();
  const [revisions, setRevisions] = useState<ItemRevision[]>();
  const [busy, setBusy] = useState<number>();
  const newest = revisions && Math.max(...revisions.map((revision) => revision.version));

  useEffect(() => {
    if (!open) return;
    setRevisions(undefined);
    let isCurrent = true;
    void attempt(() => workspace.backend.history(kind, id)).then((found) => {
      if (!isCurrent) return;
      if (found) setRevisions([...found].sort((a, b) => b.version - a.version));
      else onClose();
    });
    return () => {
      isCurrent = false;
    };
    // `onClose` is written anew by every render of the page and must not load again.
  }, [open, kind, id, workspace, attempt]);

  const restore = async (version: number) => {
    setBusy(version);
    const item = await attempt(() => workspace.restore(kind, id, version));
    setBusy(undefined);
    if (!item) return;
    toast.success(t(S.restored, { number: n(version) }));
    onRestored();
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} title={t(S.history)} description={t(S.historyText)} icon="history">
      {revisions ? (
        <ol className="history-list">
          {revisions.map(({ version, savedAt, savedBy, status }) => (
            <li key={version}>
              <div>
                <strong>{t(S.version, { number: n(version) })}</strong>
                <span>
                  {momentText(savedAt, lang)} · {savedBy}
                </span>
              </div>
              <StatusBadge status={status} />
              {version === newest ? (
                <Badge tone="blue">{t(S.current)}</Badge>
              ) : (
                <Button size="sm" icon="undo" loading={busy === version} disabled={busy !== undefined && busy !== version} onClick={() => void restore(version)}>
                  {t(S.restore)}
                </Button>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <Skeleton lines={4} />
      )}
    </Dialog>
  );
}
