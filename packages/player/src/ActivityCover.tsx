import { useContext, useMemo } from 'react';
import { Icon, Img, type IconName } from '@zero1/art';
import { PICTURE_KINDS, usedResourceIds, withSnapshots, type Activity, type Library, type Resource } from '@zero1/core';
import { LibraryProvider, Picture, SceneBackdrop, useFileUrl, useLibrary } from '@zero1/engine-sdk';
import { ENGINES } from '@zero1/engines/logic.ts';
import { defineStrings, LocaleProvider, useLocale, type Phrase } from '@zero1/i18n';
import { cx } from '@zero1/ui';
import { coverOf } from './covers/index.ts';
import { CORE_CHARACTER, Thing } from './covers/parts.tsx';
import { PlayLanguage } from './play-language.ts';
import { langFor, sceneFor } from './scene.ts';
import './cover.css';

/** What a grown-up calls each kind of game. The words come from the engines, and an administrator may choose others. */
const names = Object.entries(ENGINES).map(([id, { name }]) => [id, { en: '', fr: '', ar: '', ...name }] as const);
export const ENGINE_NAMES = defineStrings('engine', Object.fromEntries(names)) as Record<keyof typeof ENGINES, Phrase>;
export const engineIcon = (engineId: string): IconName => coverOf(engineId)?.icon ?? 'template';

export interface ActivityCoverProps {
  activity: Activity;
  /** Hides the small sign that tells which kind of game it is. */
  plain?: boolean;
  className?: string;
}

/**
 * A picture for an activity, made from its own scene and pictures. The arrangement
 * shows what to do: pairs of cards, baskets, a row that goes on, a shadow to fill. Letters on it are
 * those of the game, also when the page around it speaks another language.
 */
export function ActivityCover({ activity, plain = false, className }: ActivityCoverProps) {
  const shared = useLibrary();
  const library = useMemo(() => withSnapshots(shared, activity.snapshots), [shared, activity]);
  const { lang } = useLocale();
  const wanted = useContext(PlayLanguage) ?? lang;
  return (
    <LibraryProvider library={library}>
      <LocaleProvider lang={langFor(activity, wanted)}>
        <span className={cx('z1-cover', className)} data-engine={activity.engine.id} aria-hidden>
          {activity.thumbnail ? <OwnCover activity={activity} /> : <DrawnCover activity={activity} library={library} />}
          {!plain && (
            <span className="z1-cover-sign">
              <Icon name={engineIcon(activity.engine.id)} />
            </span>
          )}
        </span>
      </LocaleProvider>
    </LibraryProvider>
  );
}

function OwnCover({ activity }: { activity: Activity }) {
  const { url } = useFileUrl(activity.thumbnail);
  return url ? <Img className="z1-cover-own" src={url} alt="" /> : null;
}

function DrawnCover({ activity, library }: { activity: Activity; library: Library }) {
  const { dir } = useLocale();
  const scene = useMemo(() => sceneFor(activity, library, CORE_CHARACTER), [activity, library]);
  const pictures = useMemo(() => {
    const scenery = new Set([activity.scene.backgroundId, activity.scene.characterId]);
    return usedResourceIds(activity, ENGINES)
      .filter((id) => !scenery.has(id))
      .flatMap((id) => library.resource(id) ?? [])
      .filter((resource) => PICTURE_KINDS.includes(resource.kind) && (resource.image || resource.rig));
  }, [activity, library]);
  return (
    <SceneBackdrop resource={scene.background} className="z1-cover-scene">
      <span className="z1-cover-things" dir={dir}>
        <Things engineId={activity.engine.id} pictures={pictures} config={activity.config} />
      </span>
    </SceneBackdrop>
  );
}

/** What stands in front of the scene. Games of a newer version of the app show their pictures in a row. */
function Things({ engineId, pictures, config }: { engineId: string; pictures: Resource[]; config: Record<string, unknown> }) {
  const Own = coverOf(engineId)?.Cover;
  const show = (resource: Resource | undefined, silhouette = false) => resource && <Picture resource={resource} silhouette={silhouette} still alt="" />;
  if (Own) return <Own config={config} pictures={pictures} show={show} />;
  return pictures.slice(0, 3).map((resource) => <Thing key={resource.id}>{show(resource)}</Thing>);
}
