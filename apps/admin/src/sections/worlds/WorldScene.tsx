import type { CSSProperties } from 'react';
import { Avatar, draw, Drawing, Icon, type IconName } from '@zero1/art';
import type { World } from '@zero1/core';
import { CharacterView, Picture, SceneBackdrop, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ActivityCover, NewBall, NewSign } from '@zero1/player';
import { useStudio } from '@zero1/studio';
import { PagerDots, Plate, RoundButton, SpeechBubble, Stars } from '@zero1/ui';
import '@zero1/player/world/world.css';
import { CLASSROOM, type Game } from './games.ts';
import type { Layout, Point } from './layout.ts';
import { S } from './strings.ts';

/** The rings around the games, as in the app. */
const RINGS = {
  done: draw('world-done', (a) => a.ring(256, 256, 232, 252, 52, 'leaf')),
  next: draw('world-next', (a) => a.ring(256, 256, 232, 252, 52, 'yellow')),
  later: draw('world-later', (a) => a.ring(256, 256, 232, 252, 52, 'turquoise')),
  mastery: draw('world-mastery', (a) => a.ring(256, 256, 232, 252, 52, 'purple')),
};

interface WorldSceneProps {
  world: World;
  games: readonly Game[];
  layout: Layout;
  /** The very first visit: nothing is played yet, and only the shapes of the discoveries can be seen. */
  hidden: readonly Point[] | null;
}

/** A world as children see it, in the size of their screen. Give it a frame that makes it smaller. */
export function WorldScene({ world, games, layout, hidden }: WorldSceneProps) {
  const { t, n, dir } = useLocale();
  const library = useLibrary();
  const { companion = 'zero' } = useStudio();
  const { screen, path, guide, friend, points, first, stop, back, on, isNarrow } = layout;
  const isClassroom = world.id === CLASSROOM;
  const background = world.backgroundId ? library.resource(world.backgroundId) : undefined;
  const done = hidden ? 0 : 1;
  const newIn = (part: readonly Game[]) => part.filter(({ data }) => data.isNew).length;
  const [newBefore, newAfter] = [newIn(games.slice(done, first)), newIn(games.slice(Math.max(done, first + points.length)))];
  return (
    <SceneBackdrop resource={background} className="world world-scene" style={{ width: screen.width, height: screen.height }}>
      <div className="world-scene-head" data-narrow={isNarrow || undefined}>
        <RoundButton icon="back" label="" color="white" onClick={() => {}} />
        <Plate size="lg" color="yellow">
          {t(world.name) || t(S.noName)}
        </Plate>
        <span>
          {world.surprises.length > 0 && !isClassroom && (
            <span className="world-found">
              <Icon name="search" />
              {n(0)}/{n(world.surprises.length)}
            </span>
          )}
          <Avatar id="fox" color="#14B8A6" />
        </span>
      </div>

      {!isClassroom && (
        <>
          {games.length > 0 && (
            <svg className="world-trail" style={{ inset: 'auto', left: path.left, top: path.top, width: path.width, height: path.height }}>
              <path d={layout.line} />
            </svg>
          )}
          {hidden?.map(({ x, y }, i) => (
            <span key={world.surprises[i].id} className="world-surprise" style={{ left: x, top: y, '--late': `${-i * 1.7}s` } as CSSProperties}>
              <Picture resource={library.resource(world.surprises[i].resourceId)} silhouette still alt="" />
            </span>
          ))}
          <ol className="world-stops" style={{ '--d': `${stop}px`, '--label': `${layout.label}px` } as CSSProperties}>
            {games.slice(first, first + points.length).map(({ data: activity }, i) => {
              const at = first + i;
              const state = at < done ? 'done' : at === done ? 'next' : 'later';
              const sign: IconName = activity.mastery ? 'trophy' : state === 'done' ? 'check' : 'play';
              return (
                <li key={activity.id} data-state={state} data-mastery={activity.mastery || undefined} style={{ left: points[i].x, top: points[i].y }}>
                  <span className="world-stop">
                    <ActivityCover activity={activity} plain className="world-cover" />
                    <Drawing svg={RINGS[activity.mastery && state !== 'done' ? 'mastery' : state]} className="world-ring" />
                    <span className="world-sign">
                      <Icon name={sign} />
                    </span>
                    {activity.isNew && state !== 'done' && <NewSign className="world-new" />}
                  </span>
                  {state === 'done' && <Stars value={3} size="sm" className="world-stars" />}
                  <span className="world-title">{t(activity.title)}</span>
                </li>
              );
            })}
          </ol>
          <div className="world-scene-path" data-tall={path.width < path.height || undefined} style={{ left: path.left, top: path.top, width: path.width, height: path.height }}>
            {back && <RoundButton icon="previous" label="" color="white" size="lg" className="world-turn" style={{ left: back.x, top: back.y }} onClick={() => {}} />}
            {on && <RoundButton icon="next" label="" color="white" size="lg" className="world-turn" style={{ left: on.x, top: on.y }} onClick={() => {}} />}
            {back && newBefore > 0 && <NewBall count={newBefore} className="world-turn-new" style={{ left: back.x, top: back.y }} />}
            {on && newAfter > 0 && <NewBall count={newAfter} className="world-turn-new" style={{ left: on.x, top: on.y }} />}
            {layout.dots !== null && (
              <div className="world-dots" style={{ left: layout.dots }}>
                <PagerDots count={layout.pages} index={layout.page} onChange={() => {}} />
              </div>
            )}
          </div>
        </>
      )}

      <CharacterView id={companion} expression="explaining" className="world-scene-friend" style={{ left: friend.left, top: friend.top, width: friend.width }} />
      <div className="world-scene-guide" dir={dir} data-narrow={isNarrow || undefined} style={{ height: guide.height, paddingInline: layout.inset, paddingInlineStart: layout.inset + friend.width }}>
        <SpeechBubble tail="start" onListen={() => {}} className="world-scene-bubble">
          {t(world.tagline) || '…'}
        </SpeechBubble>
      </div>
    </SceneBackdrop>
  );
}
