import { useEffect, useState } from 'react';
import type { Activity, ActivityRevision } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { ActivityCover } from '@zero1/player';
import { useApp } from '@zero1/runtime';
import { Button, Dialog, EmptyState, Skeleton, useToast } from '@zero1/ui';
import { dateText } from '../../parts/dates.ts';
import { S } from './strings.ts';

/** The versions of an activity before the current one. */
export function Versions({ activity, onClose }: { activity: Activity | null; onClose(): void }) {
  const app = useApp();
  const { t, lang } = useLocale();
  const toast = useToast();
  // Stays while the dialog closes.
  const [shown, setShown] = useState(activity);
  const [revisions, setRevisions] = useState<ActivityRevision[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  if (activity && activity !== shown) {
    setShown(activity);
    setRevisions(null);
  }
  const id = activity?.id;
  useEffect(() => {
    let current = true;
    if (id) void app.workshop.revisions(id).then((found) => current && setRevisions(found));
    return () => {
      current = false;
    };
  }, [app, id]);

  const restore = async (revision: ActivityRevision) => {
    setBusy(revision.id);
    try {
      await app.workshop.restore(revision);
      toast.success(t(S.restored));
      onClose();
    } catch (error) {
      console.error('The version could not be restored.', error);
      toast.error(t(S.failed));
    } finally {
      setBusy(null);
    }
  };
  return (
    <Dialog
      open={activity !== null}
      onClose={onClose}
      icon="history"
      title={t(S.versions)}
      description={shown ? `${t(shown.title) || t(S.noTitle)}. ${t(S.versionsText)}` : undefined}
      footer={<Button onClick={onClose}>{t(S.close)}</Button>}
    >
      {revisions === null ? (
        <Skeleton className="h-24" />
      ) : revisions.length === 0 ? (
        <EmptyState title={t(S.noVersions)} text={t(S.noVersionsText)} />
      ) : (
        <ol className="versions">
          {revisions.map((revision) => (
            <li key={revision.id}>
              <ActivityCover activity={revision.activity} plain className="versions-cover" />
              <span>
                <strong>{t(revision.activity.title) || t(S.noTitle)}</strong>
                <small>
                  {dateText(revision.savedAt, lang, { dateStyle: 'medium', timeStyle: 'short' })}
                  {revision.label && ` · ${revision.label}`}
                </small>
              </span>
              <Button size="sm" loading={busy === revision.id} disabled={busy !== null && busy !== revision.id} onClick={() => void restore(revision)}>
                {t(S.restore)}
              </Button>
            </li>
          ))}
        </ol>
      )}
    </Dialog>
  );
}
