import { useParams, useSearchParams } from 'react-router';
import { useLocale } from '@zero1/i18n';
import { useApp, usePlayLang, useProgress } from '@zero1/runtime';
import { useGo, useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { activityAfter, useActivity } from '../../parts/activities.ts';
import { placeAfter } from '../worlds/place.ts';
import { Missing } from './Missing.tsx';
import { PlayActivity } from './PlayActivity.tsx';
import { K } from './strings.ts';

/** One activity, played by the active child. */
export function Screen() {
  const { activityId = '' } = useParams();
  const [params] = useSearchParams();
  const from = params.get('from');
  const app = useApp();
  const { t } = useLocale();
  const lang = usePlayLang();
  const go = useGo();
  const activity = useActivity(activityId);
  const attempts = useProgress((state) => state.attempts);
  const goBack = useGoBack(activity?.worldId ? paths.world(activity.worldId) : paths.home);
  if (!activity) return <Missing onBack={goBack} />;
  const next = activityAfter(app, activity, from, lang, attempts);
  const onPath = /^\/(worlds|lesson)\//.test(from ?? '') || (!from && activity.worldId !== null);
  // The level that a child chooses is for this game only, so the next one starts afresh.
  return (
    <PlayActivity
      key={activity.id}
      activity={activity}
      back={t(onPath ? K.toPath : K.back)}
      onBack={goBack}
      next={next && { activity: next, onPlay: () => void go(paths.play(next.id, from ? placeAfter(from, next.id) : undefined), { replace: true }) }}
    />
  );
}
