import { useState } from 'react';
import { Avatar, Mascot } from '@zero1/art';
import { attemptsToCsv, LANG_INFO, type Profile } from '@zero1/core';
import { LEVEL_NAMES, useLocale, YEARS } from '@zero1/i18n';
import { MAX_PROFILES, useApp, useProfiles } from '@zero1/runtime';
import { Button, EmptyState, IconButton, Menu, Panel, useConfirm, useToast } from '@zero1/ui';

import { useGo, usePanel } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useSaving } from '../../app/saving.ts';
import { dateText } from '../../parts/dates.ts';
import { ChildDialog } from './ChildDialog.tsx';
import { S } from './strings.ts';

/** Who plays on this device, and how the app treats them. */
export function Children() {
  const app = useApp();
  const { t, n, lang } = useLocale();
  const toast = useToast();
  const saving = useSaving();
  const panel = usePanel();
  const profiles = useProfiles((state) => state.profiles);
  const [edited, setEdited] = useState<{ child: Profile | null; count: number }>({ child: null, count: 0 });
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  const edit = (child: Profile | null) => {
    setEdited(({ count }) => ({ child, count: count + 1 }));
    setEditing(true);
  };
  const saveResults = async () => {
    setBusy(true);
    const attempts = (await Promise.all(profiles.map(({ id }) => app.progress.attemptsOf(id)))).flat();
    if (attempts.length === 0) toast.info(t(S.nothingToExport));
    else {
      const activities = [...app.library.activities(), ...app.workshop.getState().activities];
      const names = profiles.map(({ id, name, guest }) => ({ id, name: name || (guest ? t(S.guest) : '') }));
      // Excel splits columns where the decimal sign is not: in French that is the semicolon.
      const table = attemptsToCsv(attempts, activities, names, lang, lang === 'fr' ? ';' : ',');
      await saving.file({ name: `${t(S.resultsFile)} ${new Date().toISOString().slice(0, 10)}.csv`, bytes: new TextEncoder().encode(table), mime: 'text/csv' });
    }
    setBusy(false);
  };

  return (
    <>
      <Panel
        title={t(S.children)}
        description={t(S.childrenText)}
        actions={
          <Button variant="primary" icon="plus" disabled={profiles.length >= MAX_PROFILES} onClick={() => edit(null)}>
            {t(S.addChild)}
          </Button>
        }
        footer={
          profiles.length > 0 && (
            <div className="settings-foot">
              <span>{profiles.length >= MAX_PROFILES ? t(S.tooMany, { n: n(MAX_PROFILES) }) : t(S.exportHelp)}</span>
              <Button icon="export" loading={busy} onClick={() => void saveResults()}>
                {t(S.exportResults)}
              </Button>
            </div>
          )
        }
      >
        {profiles.length === 0 ? (
          <EmptyState illustration={<Mascot who="zero" expression="waving" />} title={t(S.noChildren)} text={t(S.noChildrenText)} />
        ) : (
          <ul className="child-list">
            {profiles.map((child) => (
              <Child key={child.id} child={child} onEdit={() => edit(child)} />
            ))}
          </ul>
        )}
      </Panel>
      <Panel title={t(S.lookAndSound)} description={t(S.lookAndSoundText)}>
        <div className="settings-row">
          <Button icon="language" onClick={() => panel.open('language')}>
            {t(S.language)}
          </Button>
          <Button icon="sound" onClick={() => panel.open('sound')}>
            {t(S.sound)}
          </Button>
          <Button icon="accessibility" onClick={() => panel.open('accessibility')}>
            {t(S.accessibility)}
          </Button>
        </div>
      </Panel>
      <ChildDialog key={edited.count} open={editing} onClose={() => setEditing(false)} child={edited.child} />
    </>
  );
}

function Child({ child, onEdit }: { child: Profile; onEdit(): void }) {
  const app = useApp();
  const { t, tn, lang } = useLocale();
  const go = useGo();
  const toast = useToast();
  const confirm = useConfirm();
  const name = child.name || t(S.guest);
  const facts = [
    child.guest ? t(S.guestText) : child.age !== null && tn(YEARS, child.age),
    child.lang && LANG_INFO[child.lang].nativeName,
    t(S.levelIs, { level: t(child.level === 'auto' ? S.auto : LEVEL_NAMES[child.level]) }),
    t(S.lastPlayed, { date: dateText(child.lastPlayedAt, lang) }),
  ].filter(Boolean);

  const attempt = async (work: () => Promise<unknown>, done: string) => {
    try {
      await work();
      toast.success(done);
    } catch (error) {
      console.error('The change could not be saved.', error);
      toast.error(t(S.failed));
    }
  };
  const clear = async () => {
    if (!(await confirm({ title: t(S.clearHistoryAsk, { name }), message: t(S.clearHistoryText), confirmLabel: t(S.delete), danger: true }))) return;
    await attempt(() => app.progress.clearHistory(child.id), t(S.historyCleared));
  };
  const remove = async () => {
    if (!(await confirm({ title: t(S.removeChildAsk, { name }), message: t(S.removeChildText), confirmLabel: t(S.delete), danger: true }))) return;
    await attempt(() => app.profiles.remove(child.id), t(S.childRemoved, { name }));
  };

  return (
    <li className="child-row">
      <Avatar {...child.avatar} className="child-face" />
      <div className="child-facts">
        <strong>{name}</strong>
        <span>{facts.join(' · ')}</span>
      </div>
      <Button icon="chart" onClick={(event) => void go(`${paths.progress}?child=${encodeURIComponent(child.id)}&from=${encodeURIComponent(paths.grownUps)}`, { origin: event })}>
        {t(S.progress)}
      </Button>
      <Button icon="edit" onClick={onEdit}>
        {t(S.edit)}
      </Button>
      <Menu
        label={name}
        align="end"
        trigger={<IconButton icon="more" label={t(S.more)} />}
        entries={[
          { label: t(S.clearHistory), icon: 'history', onSelect: () => void clear() },
          { label: t(S.removeChild), icon: 'trash', danger: true, onSelect: () => void remove() },
        ]}
      />
    </li>
  );
}
