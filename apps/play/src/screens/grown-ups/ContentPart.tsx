import { useEffect, useState } from 'react';
import { ContentError, type InstalledPack } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useApp, useContent, useSettings, type Settings } from '@zero1/runtime';
import { Badge, Button, formatBytes, IconButton, Panel, RadioCards, Tooltip, useConfirm, useToast } from '@zero1/ui';
import { explainFileError } from '../../app/importing.ts';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useSaving } from '../../app/saving.ts';
import { dateText } from '../../parts/dates.ts';
import { DownloadBar } from '../packs/DownloadBar.tsx';
import { PackCover } from '../packs/PackBox.tsx';
import { S as PACKS } from '../packs/strings.ts';
import { S } from './strings.ts';

type Policy = NonNullable<Settings['contentUpdates']>;

/** Where new games come from, what is installed, and the way back after a bad update. */
export function ContentPart() {
  const app = useApp();
  const { t, lang } = useLocale();
  const go = useGo();
  const toast = useToast();
  const { installed, offer, job, lastCheckedAt, canRollback } = useContent();
  const { newPacks } = app;
  const policy = useSettings((settings) => settings.contentUpdates) ?? 'ask';
  const [looking, setLooking] = useState(false);
  const [goingBack, setGoingBack] = useState(false);
  const updates = offer?.updates.filter((pack) => pack.compatible) ?? [];
  const updateBytes = updates.reduce((sum, pack) => sum + pack.downloadBytes, 0);

  const look = async () => {
    setLooking(true);
    const found = await app.content.check().catch(() => null);
    setLooking(false);
    if (!found) toast.info(t(S.notReached));
    else if (!found.updates.some((pack) => pack.compatible)) toast.success(t(S.upToDate));
  };
  const goBack = async () => {
    setGoingBack(true);
    try {
      const done = await app.content.rollback();
      toast[done ? 'success' : 'info'](t(done ? S.rolledBack : S.nothingToRollBack));
    } catch (error) {
      toast.error(t(S.failed), { message: t(explainFileError(error)) });
    } finally {
      setGoingBack(false);
    }
  };
  const names = (job?.packIds ?? []).flatMap((id) => [...installed, ...(offer?.available ?? [])].find((pack) => pack.summary.id === id)?.summary.name ?? []).map((name) => t(name));

  return (
    <>
      <Panel
        title={t(S.updates)}
        description={{ library: t(S.updatesText), files: t(PACKS.noOnlineText), 'new-version': `${t(PACKS.upToDate)}. ${t(PACKS.withNewVersion)}` }[newPacks]}
        footer={
          newPacks === 'library' && (
            <div className="settings-foot">
              <span>{lastCheckedAt ? t(S.lastChecked, { date: dateText(lastCheckedAt, lang, { dateStyle: 'medium', timeStyle: 'short' }) }) : t(S.neverChecked)}</span>
              <span className="settings-row">
                <Button icon="refresh" loading={looking} onClick={() => void look()}>
                  {t(S.checkNow)}
                </Button>
                {updates.length > 0 && !job && (
                  <Button variant="primary" icon="download" onClick={() => app.content.install(updates.map((pack) => pack.summary.id)).catch(() => {})}>
                    {t(S.updateAll)} {updateBytes > 0 && `(${formatBytes(updateBytes, lang)})`}
                  </Button>
                )}
              </span>
            </div>
          )
        }
      >
        {newPacks === 'library' ? (
          <>
            {job && <DownloadBar job={job} names={names} />}
            <RadioCards<Policy>
              label={t(S.updates)}
              hideLabel
              columns={3}
              value={policy}
              onChange={(value) => app.settings.update({ contentUpdates: value })}
              options={[
                { value: 'ask', label: t(S.ask), description: t(S.askText), icon: 'help' },
                { value: 'automatic', label: t(S.automatic), description: t(S.automaticText), icon: 'update' },
                { value: 'off', label: t(S.off), description: t(S.offText), icon: 'offline' },
              ]}
            />
          </>
        ) : null}
      </Panel>
      <Panel
        title={t(S.installed)}
        description={t(newPacks === 'new-version' ? S.insideText : S.installedText)}
        actions={
          <Button icon="packs" onClick={(event) => void go(paths.packs, { origin: event })}>
            {t(S.allPacks)}
          </Button>
        }
      >
        <ul className="pack-list">
          {installed.map((pack) => (
            <InstalledRow key={pack.id} pack={pack} busy={job !== null} />
          ))}
        </ul>
      </Panel>
      {(newPacks !== 'new-version' || canRollback) && (
        <Panel title={t(S.rollbackTitle)} description={t(S.rollbackText)}>
          <Button icon="history" loading={goingBack} disabled={!canRollback || job !== null} onClick={() => void goBack()}>
            {t(canRollback ? S.rollback : S.nothingToRollBack)}
          </Button>
        </Panel>
      )}
    </>
  );
}

const SHOWN = 4;

function InstalledRow({ pack, busy }: { pack: InstalledPack; busy: boolean }) {
  const app = useApp();
  const { t, n, listOf, lang } = useLocale();
  const toast = useToast();
  const confirm = useConfirm();
  const saving = useSaving();
  const [copying, setCopying] = useState(false);
  const [size, setSize] = useState<number | null>(null);
  const inApp = app.content.isInApp(pack.id);
  const name = t(pack.summary.name);
  useEffect(() => {
    if (!inApp) void app.content.storageReport().then((report) => setSize(report.packs.find((entry) => entry.id === pack.id)?.bytes ?? null));
  }, [app, inApp, pack]);

  const list = (names: string[]) => {
    const some = listOf(names.slice(0, SHOWN));
    return names.length > SHOWN ? `${some} ${t(S.andMore, { n: n(names.length - SHOWN) })}` : some;
  };
  const copy = async () => {
    setCopying(true);
    await saving.pack(pack.id);
    setCopying(false);
  };
  const remove = async () => {
    const { activities, sequences } = await app.content.dependents(pack.id);
    const message = (
      <span className="grid gap-2">
        {size !== null && <span>{t(S.removePackText, { size: formatBytes(size, lang) })}</span>}
        {activities.length > 0 && <span>{t(S.affected, { names: list(activities.map((activity) => t(activity.title))) })}</span>}
        {sequences.length > 0 && <strong>{t(S.affectedLessons, { names: list(sequences.map((lesson) => t(lesson.title))) })}</strong>}
      </span>
    );
    if (!(await confirm({ title: t(S.removePackAsk, { name }), message, confirmLabel: t(S.removePack), danger: true, icon: 'trash' }))) return;
    try {
      await app.content.remove(pack.id);
      toast.success(t(S.packRemoved, { name }));
    } catch (error) {
      console.error('The pack could not be removed.', error);
      toast.error(t(S.failed), error instanceof ContentError ? { message: t(explainFileError(error)) } : undefined);
    }
  };

  return (
    <li>
      <PackCover summary={pack.summary} className="pack-list-cover" />
      <div className="child-facts">
        <strong>{name}</strong>
        <span>
          {t(S.version, { n: n(pack.summary.version) })} · {formatBytes(size ?? pack.summary.bytes, lang)}
        </span>
      </div>
      {inApp && <Badge>{t(S.partOfApp)}</Badge>}
      {app.newPacks !== 'new-version' && (
        <Button icon="usb" loading={copying} onClick={() => void copy()}>
          {t(copying ? S.copying : S.copyPack)}
        </Button>
      )}
      {!inApp && (
        <Tooltip label={t(S.removePack)}>
          <IconButton icon="trash" label={t(S.removePack)} disabled={busy} onClick={() => void remove()} />
        </Tooltip>
      )}
    </li>
  );
}
