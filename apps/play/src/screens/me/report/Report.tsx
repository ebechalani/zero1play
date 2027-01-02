import { useEffect, useMemo, useRef, useState } from 'react';
import { Avatar, Icon, Mascot } from '@zero1/art';
import { summarise, type Attempt, type Profile } from '@zero1/core';
import { Picture } from '@zero1/engine-sdk';
import { langOf, useLocale } from '@zero1/i18n';
import { useApp, useProfiles, useSettings } from '@zero1/runtime';
import { Button, EmptyState, Panel, Spinner } from '@zero1/ui';
import { useGoBack } from '../../../app/navigation.ts';
import { paths } from '../../../app/paths.ts';
import { useMusic } from '../../../app/sound.ts';
import { useLibraryContent } from '../../../parts/activities.ts';
import { dateText } from '../../../parts/dates.ts';
import { printPaper } from '../../../parts/paper.ts';
import { useSaveResults } from '../../../parts/results.ts';
import { ToolPage } from '../../../parts/ToolPage.tsx';
import { Skills } from './Skills.tsx';
import { S, TIMES } from './strings.ts';
import { useTimeText } from './useTimeText.ts';
import { Week } from './Week.tsx';
import { Worlds } from './Worlds.tsx';
import '../../../parts/paper.css';
import './report.css';

/** What a parent or a teacher wants to know about one child: how much, what goes well, and what to practise. */
export function Report({ childId }: { childId: string }) {
  const app = useApp();
  const { t } = useLocale();
  const back = useGoBack(paths.grownUps);
  const child = useProfiles((state) => state.profiles.find(({ id }) => id === childId));
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  const paper = useRef<HTMLDivElement>(null);
  const saveTable = useSaveResults();
  useMusic(null);
  useEffect(() => {
    let isHere = true;
    void app.progress.attemptsOf(childId).then((found) => isHere && setAttempts(found));
    return () => {
      isHere = false;
    };
  }, [app, childId]);

  const name = child?.name || t(S.guest);
  const hasPlayed = child !== undefined && attempts !== null && attempts.length > 0;
  return (
    <ToolPage
      title={t(S.title)}
      onBack={(origin) => void back(origin)}
      actions={
        hasPlayed && (
          <>
            <Button icon="export" onClick={() => void saveTable(attempts, [{ id: child.id, name }])}>
              {t(S.save)}
            </Button>
            {app.platform.kind !== 'mobile' && (
              <Button variant="primary" icon="print" onClick={() => void printPaper(paper.current!)}>
                {t(S.print)}
              </Button>
            )}
          </>
        )
      }
    >
      <div className="report paper" ref={paper}>
        {!child ? (
          <EmptyState illustration={<Mascot who="zero" expression="thinking" />} title={t(S.gone)} />
        ) : attempts === null ? (
          <Spinner />
        ) : attempts.length === 0 ? (
          <EmptyState illustration={<Mascot who="one" expression="waving" />} title={t(S.empty)} text={t(S.emptyText)} />
        ) : (
          <Sheet child={child} name={name} attempts={attempts} />
        )}
      </div>
    </ToolPage>
  );
}

function Sheet({ child, name, attempts }: { child: Profile; name: string; attempts: Attempt[] }) {
  const app = useApp();
  const library = useLibraryContent();
  const { t, tn, n, lang } = useLocale();
  const timeText = useTimeText();
  const deviceLang = useSettings((settings) => settings.playLang ?? settings.lang);
  const { revision } = library;
  const summary = useMemo(() => {
    // The games that this child finds on its map: those in its own language, and in the classroom those of this device.
    const onMap = library.activities().filter(({ worldId, languages }) => worldId !== null && languages.includes(child.lang ?? deviceLang));
    const activities = [...onMap, ...app.workshop.getState().activities];
    return summarise({ attempts, activities, catalog: library.catalog, now: new Date().toISOString() });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the revision stands for the content
  }, [app, library, revision, attempts, child.lang, deviceLang]);
  const { totals, worlds, week, strongest, developing } = summary;
  const missed = summary.missed.flatMap(({ resourceId, times }) => {
    const resource = library.resource(resourceId);
    return resource ? [{ resource, times }] : [];
  });
  const facts = [
    { icon: 'play', label: S.games, value: n(totals.completed) },
    { icon: 'star', label: S.stars, value: n(totals.stars) },
    { icon: 'timer', label: S.time, value: timeText(totals.timeMs) },
    ...(totals.accuracy === null ? [] : [{ icon: 'check', label: S.firstTry, value: t(S.percent, { n: n(Math.round(totals.accuracy * 100)) }) } as const]),
  ] as const;
  return (
    <div className="report-sheet">
      <header className="report-head">
        <Avatar {...child.avatar} />
        <h2 lang={langOf(name)}>{name}</h2>
        <p>{dateText(new Date().toISOString(), lang, { dateStyle: 'long' })}</p>
      </header>
      <dl className="report-facts">
        {facts.map(({ icon, label, value }) => (
          <div key={icon}>
            <dt>
              <Icon name={icon} />
              {t(label)}
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Panel title={t(S.strong)} description={t(S.strongText)} className="report-half">
        <Skills skills={strongest} catalog={library.catalog} empty={t(S.strongEmpty)} />
      </Panel>
      <Panel title={t(S.open)} description={t(S.openText)} className="report-half">
        <Skills skills={developing} catalog={library.catalog} empty={t(S.openEmpty)} />
      </Panel>
      <Panel title={t(S.week)} description={t(S.weekText)} className="report-half">
        <Week days={week} />
      </Panel>
      {missed.length > 0 && (
        <Panel title={t(S.missed)} description={t(S.missedText)} className="report-half">
          <ul className="report-missed">
            {missed.map(({ resource, times }) => (
              <li key={resource.id}>
                <Picture resource={resource} still alt="" />
                <strong>{t(resource.name)}</strong>
                <span>{tn(TIMES, times)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <Panel title={t(S.worlds)} className="report-wide">
        <Worlds worlds={worlds.filter(({ activities, lastPlayedAt }) => activities > 0 || lastPlayedAt)} known={library.catalog.worlds} />
      </Panel>
    </div>
  );
}
