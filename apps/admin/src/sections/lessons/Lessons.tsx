import { useMemo } from 'react';
import { Icon } from '@zero1/art';
import type { AdminItem } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { LessonCover, StoryCover } from '@zero1/player';
import { LinkButton } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { editorPath } from '../../app/nav.ts';
import { S as APP } from '../../app/strings.ts';
import { Page } from '../../parts/Page.tsx';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { S as K } from '../../parts/strings.ts';
import { useListTools } from '../../parts/useListTools.tsx';
import { S as A } from '../activities/strings.ts';
import { useSpot } from '../categories/spot.ts';
import { R } from '../releases/strings.ts';
import { P as W } from '../worlds/strings.ts';
import { P, S } from './strings.ts';
import './lessons.css';

export function Screen() {
  const { t } = useLocale();
  const stories = useItems('mission');
  const lessons = useItems('sequence');
  const packs = useItems('pack');
  const items = useMemo(() => [...stories, ...lessons], [stories, lessons]);
  const { found, tools, nothing, isFiltered } = useListTools(items);
  useSpot('lessons');
  const packsOf = useMemo(() => {
    const map = new Map<string, AdminItem<'pack'>[]>();
    for (const pack of packs) for (const id of [...pack.data.sequenceIds, ...pack.data.missionIds]) map.set(id, [...(map.get(id) ?? []), pack]);
    return map;
  }, [packs]);
  const foundStories = found.filter((item): item is AdminItem<'mission'> => item.kind === 'mission');
  const foundLessons = found.filter((item): item is AdminItem<'sequence'> => item.kind === 'sequence');
  return (
    <Page
      title={t(APP.lessons)}
      description={t(S.text)}
      actions={
        <>
          <LinkButton variant="secondary" icon="plus" href="#/stories/new">
            {t(S.addStory)}
          </LinkButton>
          <LinkButton variant="primary" icon="plus" href="#/lessons/new">
            {t(S.addLesson)}
          </LinkButton>
        </>
      }
    >
      {items.length > 0 && tools}
      {isFiltered && found.length === 0 && nothing}
      {(foundStories.length > 0 || !isFiltered) && (
        <section>
          <h2 className="lessons-heading">{t(S.stories)}</h2>
          {foundStories.length === 0 && <p className="quiet">{t(S.noStories)}</p>}
          <ul className="lessons-grid">
            {foundStories.map((item) => (
              <li key={item.id}>
                <StoryCard item={item} packs={packsOf.get(item.id)} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {(foundLessons.length > 0 || !isFiltered) && (
        <section>
          <h2 className="lessons-heading">{t(S.lessons)}</h2>
          {foundLessons.length === 0 && <p className="quiet">{t(S.noLessons)}</p>}
          <ul className="lessons-grid">
            {foundLessons.map((item) => (
              <li key={item.id}>
                <LessonCard item={item} packs={packsOf.get(item.id)} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </Page>
  );
}

type Packs = readonly AdminItem<'pack'>[] | undefined;

function StoryCard({ item, packs }: { item: AdminItem<'mission'>; packs: Packs }) {
  const { t, tn, n } = useLocale();
  const { id, data, status } = item;
  const [from, to] = data.ageRange;
  const { worlds } = useLibrary().catalog;
  const world = worlds.find((one) => one.id === data.worldId);
  return (
    <a className="lesson-card" href={`#${editorPath('mission', id)}`}>
      <StoryCover story={data} plain />
      <strong>{t(data.title) || t(R.untitled)}</strong>
      <span className="lesson-card-facts">{[tn(P.scenes, data.scenes.length), t(S.ages, { from: n(from), to: n(to) }), t(world?.name)].filter(Boolean).join(' · ')}</span>
      <WhoGetsIt item={item} packs={packs} />
      {status !== 'published' && <StatusBadge status={status} />}
    </a>
  );
}

function LessonCard({ item, packs }: { item: AdminItem<'sequence'>; packs: Packs }) {
  const { t, tn, n } = useLocale();
  const library = useLibrary();
  const { id, data, status } = item;
  const [from, to] = data.ageRange;
  const games = data.steps.flatMap(({ activityId }) => library.activity(activityId) ?? []);
  return (
    <a className="lesson-card" href={`#${editorPath('sequence', id)}`}>
      <LessonCover lesson={data} activities={games} plain />
      <strong>{t(data.title) || t(R.untitled)}</strong>
      <span className="lesson-card-facts">
        {tn(W.games, data.steps.length)} · {t(S.ages, { from: n(from), to: n(to) })}
      </span>
      <WhoGetsIt item={item} packs={packs} />
      {status !== 'published' && <StatusBadge status={status} />}
    </a>
  );
}

/** Everybody, or those who have one of its packs. Something finished that nobody gets deserves a word. */
function WhoGetsIt({ item: { status, inCore }, packs = [] }: { item: AdminItem; packs: Packs }) {
  const { t, listOf } = useLocale();
  if (status === 'published' && !inCore && !packs.some((pack) => pack.status === 'published'))
    return (
      <span className="lesson-card-packs" data-missing>
        <Icon name="warning" />
        {t(A.needsHome)}
      </span>
    );
  const homes = [...(inCore ? [t(K.inCore)] : []), ...packs.map(({ id, data }) => t(data.name) || id)];
  if (homes.length === 0) return null;
  return (
    <span className="lesson-card-packs">
      <Icon name="packs" />
      {listOf(homes)}
    </span>
  );
}
