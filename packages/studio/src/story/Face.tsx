import { memo } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { LANG_INFO, type Activity, type Lang, type MissionScene } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { ActivityCover, SceneCover, type Cast } from '@zero1/player';
import { S } from './strings.ts';

export const KINDS = {
  dialogue: { name: S.talk, icon: 'talk' },
  activity: { name: S.game, icon: 'activities' },
  ending: { name: S.end, icon: 'finish' },
} as const satisfies Record<MissionScene['type'], { name: unknown; icon: IconName }>;

export interface FaceProps {
  scene: MissionScene;
  worldId: string | null;
  /** Who says goodbye at the end of this story. */
  friends: Cast;
  /** The game of the scene, if it is here. */
  activity: Activity | undefined;
  /** Its first words. Empty when nothing is written yet. */
  words: string;
  lang: Lang;
}

/** What a scene looks like on the map: a small picture, and how it begins. Drawn again only when one of these changes. */
export const Face = memo(function Face({ scene, worldId, friends, activity, words, lang }: FaceProps) {
  const { t } = useLocale();
  const { name, icon } = KINDS[scene.type];
  return (
    <>
      <span className="st-face-picture">
        {scene.type !== 'activity' ? <SceneCover scene={scene} worldId={worldId} friends={friends} /> : activity ? <ActivityCover activity={activity} plain /> : <span className="st-face-gone"><Icon name="activities" /></span>}
        <span className="st-face-kind" data-kind={scene.type}>
          <Icon name={icon} />
        </span>
      </span>
      <span className="st-face-words">
        <span className="sr-only">{t(name)}: </span>
        {words ? (
          <strong lang={lang} dir={LANG_INFO[lang].dir}>
            {words}
          </strong>
        ) : (
          <span className="st-face-empty">{t(scene.type === 'activity' ? S.gone : scene.type === 'ending' ? S.end : S.silent)}</span>
        )}
      </span>
    </>
  );
});
