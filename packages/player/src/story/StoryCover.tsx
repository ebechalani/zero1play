import { useMemo } from 'react';
import { Icon, Img } from '@zero1/art';
import { scenesInOrder, withSnapshots, type DialogueScene, type EndingScene, type Expression, type Mission } from '@zero1/core';
import { CharacterView, LibraryProvider, Picture, SceneBackdrop, useFileUrl, useLibrary } from '@zero1/engine-sdk';
import { cx } from '@zero1/ui';
import '../cover.css';
import { castAt, castOfAll, type Cast } from './cast.ts';

export interface StoryCoverProps {
  story: Mission;
  /** Hides the small sign that tells that this is a story. */
  plain?: boolean;
  className?: string;
}

/** The picture of a story, like a poster: where it begins, what it is about, and who is in it. */
export function StoryCover({ story, plain = false, className }: StoryCoverProps) {
  const shared = useLibrary();
  const library = useMemo(() => withSnapshots(shared, story.snapshots), [shared, story]);
  const { url } = useFileUrl(story.cover);
  return (
    <LibraryProvider library={library}>
      <span className={cx('z1-cover', 'z1-cover-story', className)} aria-hidden>
        {url ? <Img className="z1-cover-own" src={url} alt="" /> : <Poster story={story} />}
        {!plain && (
          <span className="z1-cover-sign">
            <Icon name="character" />
          </span>
        )}
      </span>
    </LibraryProvider>
  );
}

const linesOf = (scenes: readonly (DialogueScene | EndingScene)[]) => scenes.flatMap((scene) => (scene.type === 'dialogue' ? scene.lines : []));

function Poster({ story }: { story: Mission }) {
  const library = useLibrary();
  const still = useMemo((): StillProps => {
    const scenes = scenesInOrder(story).filter((scene): scene is DialogueScene | EndingScene => scene.type !== 'activity');
    const first = (key: 'backgroundId' | 'propId') => scenes.map((scene) => scene[key]).find((id) => id !== null && library.resource(id) !== undefined) ?? null;
    return { worldId: story.worldId, backgroundId: first('backgroundId'), propId: first('propId'), ...castOfAll(linesOf(scenes)), looks: ['happy', 'waving'] };
  }, [story, library]);
  return <Still {...still} />;
}

/** Those who say goodbye at the end of a story. */
export const friendsOf = (story: Mission): Cast => castOfAll(linesOf(story.scenes.filter((scene) => scene.type !== 'activity')));

export interface SceneCoverProps {
  scene: DialogueScene | EndingScene;
  worldId: string | null;
  /** Who is there at the end. See `friendsOf`. */
  friends: Cast;
  className?: string;
}

/** One moment of a story as a small picture: how a scene begins. */
export function SceneCover({ scene, worldId, friends, className }: SceneCoverProps) {
  const { backgroundId, propId } = scene;
  const cast = scene.type === 'dialogue' ? castAt(scene.lines, 0) : friends;
  const first = scene.type === 'dialogue' ? scene.lines[0] : undefined;
  const look = (id: string | null): Expression => (!first ? 'celebrating' : id === first.speaker ? (first.expression as Expression) : 'idle');
  return (
    <span className={cx('z1-cover', 'z1-cover-story', className)} aria-hidden>
      <Still {...{ worldId, backgroundId, propId, ...cast }} looks={[look(cast.start), look(cast.end)]} />
    </span>
  );
}

interface StillProps {
  worldId: string | null;
  backgroundId: string | null;
  propId: string | null;
  start: string | null;
  end: string | null;
  looks: [start: Expression, end: Expression];
}

function Still({ worldId, backgroundId, propId, start, end, looks }: StillProps) {
  const library = useLibrary();
  const world = library.catalog.worlds.find(({ id }) => id === worldId);
  const background = [backgroundId, world?.backgroundId, 'bg-classroom'].map((id) => library.resource(id ?? '')).find((found) => found !== undefined);
  const thing = library.resource(propId ?? '');
  return (
    <SceneBackdrop resource={background} className="z1-cover-scene">
      <span className="z1-cover-cast">
        {start && <CharacterView id={start} expression={looks[0]} still />}
        {thing && <Picture resource={thing} still alt="" />}
        {end && <CharacterView id={end} expression={looks[1]} flip still />}
      </span>
    </SceneBackdrop>
  );
}
