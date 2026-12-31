import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import type { StorageReport } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useApp, useContent, useProfiles, useWorkshop } from '@zero1/runtime';
import { Button, Checkbox, Dialog, formatBytes, Panel, Skeleton, useToast } from '@zero1/ui';
import { useSaving } from '../../app/saving.ts';
import { S } from './strings.ts';

/** How much room the app takes, what it keeps, and how to delete all of it. */
export function StoragePart() {
  const app = useApp();
  const { t, lang } = useLocale();
  const toast = useToast();
  const { installed, job } = useContent();
  const saving = useSaving();
  const mine = useWorkshop((state) => state);
  const hasWork = Object.values(mine).some((list) => list.length > 0);
  const [report, setReport] = useState<StorageReport | null>(null);
  const [cleaning, setCleaning] = useState(false);
  const [asking, setAsking] = useState(0);

  const measure = useCallback(() => app.content.storageReport().then(setReport), [app]);
  useEffect(() => void measure(), [measure, installed, mine]);
  const cleanUp = async () => {
    setCleaning(true);
    const { files, bytes, isShared } = await app.content.cleanUp();
    await measure();
    setCleaning(false);
    if (files > 0) toast.success(t(S.cleaned, { size: formatBytes(bytes, lang) }));
    else toast.info(t(isShared ? S.otherWindow : S.nothingToClean));
  };

  const parts = report && [
    { id: 'packs', label: t(S.inPacks), bytes: report.packs.reduce((sum, pack) => sum + pack.bytes, 0), color: 'var(--color-blue)' },
    { id: 'shared', label: t(S.inShared), bytes: report.shared, color: 'var(--color-turquoise)' },
    { id: 'activities', label: t(S.inActivities), bytes: report.activities, color: 'var(--color-yellow)' },
    { id: 'pictures', label: t(S.inPictures), bytes: report.pictures, color: 'var(--color-coral)' },
    { id: 'other', label: t(S.inOther), bytes: report.other, color: 'var(--color-slate)' },
  ];
  return (
    <>
      <Panel
        title={t(S.usage)}
        description={report ? t(S.usageText, { size: formatBytes(report.total, lang) }) : undefined}
        actions={
          <Button icon="refresh" loading={cleaning} disabled={!report || report.other === 0 || job !== null} onClick={() => void cleanUp()}>
            {t(S.cleanUp)}
          </Button>
        }
      >
        {parts ? (
          <>
            {report.total > 0 && (
              <div className="usage-bar" aria-hidden>
                {parts.filter((part) => part.bytes > 0).map((part) => (
                  <span key={part.id} style={{ '--share': part.bytes, '--color': part.color } as CSSProperties} />
                ))}
              </div>
            )}
            <dl className="usage-list">
              {parts.map((part) => (
                <div key={part.id} style={{ '--color': part.color } as CSSProperties}>
                  <dt>{part.label}</dt>
                  <dd>{formatBytes(part.bytes, lang)}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <Skeleton className="h-16" />
        )}
      </Panel>
      {hasWork && (
        <Panel title={t(S.copyTitle)} description={t(S.copyText)}>
          <Button icon="export" onClick={() => void saving.everything()}>
            {t(S.copySave)}
          </Button>
        </Panel>
      )}
      <Panel title={t(S.privacy)}>
        <div className="settings-text">
          <p>{t(S.privacy1)}</p>
          <p>{t(S.privacy2)}</p>
          <p>{t(S.privacyVoice)}</p>
          <p>{t(S.privacy3)}</p>
        </div>
      </Panel>
      <Panel title={t(S.eraseTitle)} description={t(S.eraseText)}>
        <Button variant="danger" icon="trash" onClick={() => setAsking((count) => count + 1)}>
          {t(S.erase)}
        </Button>
      </Panel>
      {asking > 0 && <EraseDialog key={asking} />}
    </>
  );
}

/** Deleting everything takes a little longer on purpose: it offers a copy first, and asks for a second yes. */
function EraseDialog() {
  const app = useApp();
  const { t, n } = useLocale();
  const toast = useToast();
  const saving = useSaving();
  const { activities, lessons, stories } = useWorkshop((state) => state);
  const children = useProfiles((state) => state.profiles.length);
  const [open, setOpen] = useState(true);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const erase = async () => {
    if (!sure || busy) return;
    setBusy(true);
    try {
      await app.eraseEverything();
    } catch (error) {
      console.error('Not everything could be deleted.', error);
      setBusy(false);
      toast.error(t(S.failed));
    }
  };
  return (
    <Dialog
      open={open}
      onClose={() => setOpen(false)}
      onSubmit={() => void erase()}
      size="sm"
      icon="trash"
      tone="coral"
      title={t(S.eraseAsk)}
      description={t(S.eraseText)}
      footer={
        <>
          <Button onClick={() => setOpen(false)} data-autofocus>
            {t(S.cancel)}
          </Button>
          <Button variant="danger" type="submit" disabled={!sure} loading={busy}>
            {t(S.eraseNow)}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <p>
          <strong>
            {t(S.eraseCounted, { children: n(children), games: n(activities.length), lessons: n(lessons.length), stories: n(stories.length) })}
          </strong>
        </p>
        {activities.length + lessons.length + stories.length > 0 && (
          <Button icon="export" className="justify-self-start" onClick={() => void saving.everything()}>
            {t(S.saveFirst)}
          </Button>
        )}
        <Checkbox label={t(S.eraseSure)} checked={sure} onChange={setSure} />
      </div>
    </Dialog>
  );
}
