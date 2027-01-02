import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useParams } from 'react-router';
import { draw, Drawing, Icon, stretched, type RampName } from '@zero1/art';
import type { Expression, Reward, World } from '@zero1/core';
import { CharacterView, Picture, SceneBackdrop, useLibrary, useStageSize } from '@zero1/engine-sdk';
import { useLocale, type Translatable } from '@zero1/i18n';
import { ActivityCover, EffectsContext, EffectsLayer, NewBall, NewSign, useEffects, useWorldColors } from '@zero1/player';
import { freeSpots, layPage, partsOf, spotIn, type Point } from '@zero1/player/world/trail.ts';
import { useActiveProfile, useApp, useSettings } from '@zero1/runtime';
import { PagerDots, RoundButton, SpeechBubble, Stars } from '@zero1/ui';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useMusic, useSpeak } from '../../app/sound.ts';
import { CLASSROOM, useLibraryContent, useWorldPath, type Stop } from '../../parts/activities.ts';
import { usePlayer, usePlayerSettings } from '../../parts/players.ts';
import { RewardDialog } from '../../parts/RewardDialog.tsx';
import { PlayerBadge, ScreenHead } from '../../parts/ScreenHead.tsx';
import { Missing } from '../play/Missing.tsx';
import { Classroom } from './Classroom.tsx';
import { placeOf } from './place.ts';
import { K, NEW_GAMES } from './strings.ts';
import '@zero1/player/world/world.css';

/** What the companion says at the edge of the path. */
interface Remark {
  text: Translatable;
  expression: Expression;
}

/** A world from the inside: a path of games, small discoveries, and the companion. */
export function Screen() {
  const { worldId = '' } = useParams();
  const library = useLibraryContent();
  const player = usePlayer();
  const go = useGo();
  const world = library.catalog.worlds.find((entry) => entry.id === worldId && entry.enabled);
  const toMap = (origin?: Element) => void go(paths.worlds, { origin, direction: 'out', replace: true });
  if (!world) return <Missing onBack={toMap} />;
  if (!player) return null;
  return <Inside key={world.id} world={world} companion={player.companion} onBack={toMap} />;
}

function Inside({ world, companion, onBack }: { world: World; companion: string; onBack(origin: Element): void }) {
  const app = useApp();
  const library = useLibrary();
  const { t, n } = useLocale();
  const speak = useSpeak();
  const go = useGo();
  const { reducedMotion } = usePlayerSettings();
  const { effects, layer } = useEffects(!reducedMotion, useWorldColors(world.id));
  const found = useActiveProfile()?.surprises ?? [];
  const stops = useWorldPath(world.id);
  const isExplored = stops.length > 0 && stops.every((stop) => stop.state === 'done');
  const [remark, setRemark] = useState<Remark>({ text: world.tagline, expression: 'waving' });
  const [talking, setTalking] = useState(false);
  const [rewards, setRewards] = useState<Reward[]>([]);
  useMusic(world.music ?? world.id);

  const say = async (next: Remark) => {
    setRemark(next);
    setTalking(true);
    await speak(next.text);
    setTalking(false);
  };
  useEffect(() => {
    void (async () => {
      setTalking(true);
      await speak(world.name);
      setTalking(false);
      if (isExplored) await say({ text: K.explored, expression: 'celebrating' });
      else await say({ text: world.tagline, expression: 'explaining' });
    })();
    // Said once, when the world opens.
  }, []);

  const discover = async (surprise: World['surprises'][number], element: Element) => {
    app.audio.sfx('collect');
    effects.sparkle(element, 18);
    void say({ text: surprise.fact, expression: 'surprised' });
    try {
      const earned = await app.progress.findSurprise(surprise.id);
      if (earned.length > 0) setRewards(earned);
    } catch (error) {
      console.error('A discovery could not be saved.', error);
    }
  };
  const discovered = world.surprises.filter(({ id }) => found.includes(id)).length;

  return (
    <EffectsContext value={effects}>
      <main className="h-full">
        <SceneBackdrop resource={world.backgroundId ? library.resource(world.backgroundId) : undefined} className="world" style={{ '--world': world.palette.primary } as CSSProperties}>
          <ScreenHead onBack={onBack} title={t(world.name)}>
            {stops.length > 0 && (
              <RoundButton icon="grid" color="white" label={t(K.allHere)} onClick={(event) => void go(placeOf({ worldId: world.id, from: paths.world(world.id) }), { origin: event })} />
            )}
            {world.surprises.length > 0 && (
              <span className="world-found" role="img" aria-label={t(K.discoveries, { done: n(discovered), count: n(world.surprises.length) })}>
                <Icon name="search" />
                {n(discovered)}/{n(world.surprises.length)}
              </span>
            )}
            <PlayerBadge />
          </ScreenHead>
          {world.id === CLASSROOM ? (
            <Classroom />
          ) : (
            <Path world={world} stops={stops} found={found} onDiscover={(surprise, element) => void discover(surprise, element)} />
          )}
          <div className="world-guide">
            <CharacterView id={companion} expression={talking ? remark.expression : 'idle'} talking={talking} className="world-friend" />
            <SpeechBubble tail="start" speaking={talking} onListen={() => void say(remark)} live className="world-bubble">
              {t(remark.text)}
            </SpeechBubble>
          </div>
        </SceneBackdrop>
      </main>
      <EffectsLayer ref={layer} />
      <RewardDialog rewards={rewards} onDone={() => setRewards([])} />
    </EffectsContext>
  );
}

const zero = (name: string, paint: RampName) => stretched(draw(`stop-${name}`, (a) => a.ring(256, 256, 232, 252, 52, paint)));
const RINGS: Record<Stop['state'] | 'mastery', string> = {
  done: zero('done', 'leaf'),
  next: zero('next', 'yellow'),
  later: zero('later', 'turquoise'),
  mastery: zero('mastery', 'purple'),
};

interface PathProps {
  world: World;
  stops: Stop[];
  found: string[];
  onDiscover(surprise: World['surprises'][number], element: Element): void;
}

function Path({ world, stops, found, onDiscover }: PathProps) {
  const { audio } = useApp();
  const library = useLibrary();
  const { t, tn, n, listOf, dir } = useLocale();
  const go = useGo();
  const box = useRef<HTMLDivElement>(null);
  const size = useStageSize(box);
  const scale = useSettings((settings) => settings.textSize);
  const isReady = size.width > 0 && size.height > 0;

  const room = useMemo(() => {
    const { left = 0, right = 0, bottom = 0 } = box.current?.getBoundingClientRect() ?? {};
    const margins = [left, window.innerWidth - right];
    const rtl = dir === 'rtl';
    const [before, after] = rtl ? margins.reverse() : margins;
    // On most screens the companion is taller than its words and looks into the path.
    const friend = box.current?.closest('.world')?.querySelector('.world-friend')?.getBoundingClientRect();
    const reach = friend?.width && friend.top < bottom ? Math.max(0, rtl ? right - friend.left : friend.right - left) : 0;
    return { ...size, before, after, rtl, scale, friend: reach };
  }, [size, dir, scale]);
  const nextAt = stops.findIndex((stop) => stop.state === 'next');
  const [turned, setTurned] = useState<number | null>(null);
  const part = turned ?? Math.floor(Math.max(0, nextAt) / partsOf(stops.length, room).perPage);
  const { page, pages, first, points, size: stopSize, label, line, back, on, dots, buttons, names } = useMemo(() => layPage(stops.length, part, room), [stops.length, part, room]);

  const background = world.backgroundId ? library.resource(world.backgroundId) : undefined;
  const spots = useMemo(() => {
    if (!isReady || !box.current) return [];
    // The scene reaches further than the path: behind the title and the companion.
    const screen = box.current.closest('.world')!;
    const scene = screen.getBoundingClientRect();
    const own = box.current.getBoundingClientRect();
    const friend = screen.querySelector('.world-friend')?.getBoundingClientRect();
    const companion = friend && { left: friend.left - own.left, top: friend.top - own.top, right: friend.right - own.left, bottom: friend.bottom - own.top };
    const { width = 1600, height = 900 } = background?.image ?? {};
    const wanted = world.surprises.map((surprise) => {
      const spot = spotIn(scene, { width, height }, surprise);
      return { x: spot.x + scene.left - own.left, y: spot.y + scene.top - own.top };
    });
    return freeSpots(wanted, points, stopSize * 0.62 + 44, size.width, size.height, 40, [...(companion ? [companion] : []), ...buttons, ...names]);
  }, [isReady, world, points, stopSize, buttons, names, size, background]);

  const enter = ({ activity }: Stop, element: Element) => {
    audio.sfx('open');
    void go(paths.play(activity.id, paths.world(world.id)), { origin: element });
  };
  /** An arrow to another part of the path. It tells how many new games wait there. */
  const turn = (at: Point, isOn: boolean) => {
    const fresh = (isOn ? stops.slice(first + points.length) : stops.slice(0, first)).filter(({ isNew }) => isNew).length;
    const label = t(isOn ? K.nextPart : K.previousPart);
    return (
      <>
        <RoundButton
          icon={isOn ? 'next' : 'previous'}
          color="white"
          size="lg"
          label={fresh > 0 ? listOf([label, tn(NEW_GAMES, fresh)]) : label}
          className="world-turn"
          style={{ left: at.x, top: at.y }}
          onClick={() => setTurned(page + (isOn ? 1 : -1))}
        />
        {fresh > 0 && <NewBall count={fresh} className="world-turn-new" style={{ left: at.x, top: at.y }} />}
      </>
    );
  };

  return (
    <div className="world-path" data-tall={size.width < size.height || undefined} ref={box}>
      {isReady && (
        <>
          <svg className="world-trail" width={size.width} height={size.height} aria-hidden>
            <path d={line} />
          </svg>
          {spots.map((spot, index) => {
            const surprise = world.surprises[index];
            const resource = library.resource(surprise.resourceId);
            const isFound = found.includes(surprise.id);
            if (!resource) return null;
            return (
              <button
                key={surprise.id}
                type="button"
                className="world-surprise"
                data-found={isFound || undefined}
                style={{ left: spot.x, top: spot.y, '--late': `${-index * 1.7}s` } as CSSProperties}
                aria-label={isFound ? t(resource.name) : t(K.discovery)}
                onClick={(event) => onDiscover(surprise, event.currentTarget)}
              >
                <Picture resource={resource} silhouette={!isFound} still alt="" />
              </button>
            );
          })}
          <ol className="world-stops" style={{ '--d': `${stopSize}px`, '--label': `${label}px` } as CSSProperties}>
            {stops.slice(first, first + points.length).map((stop, index) => {
              const { activity, state, stars, isNew } = stop;
              const title = t(activity.mastery ? K.challenge : K.game, { n: n(first + index + 1), title: t(activity.title) });
              return (
                <li key={activity.id} data-state={state} data-mastery={activity.mastery || undefined} style={{ left: points[index].x, top: points[index].y }}>
                  <button type="button" className="world-stop" aria-label={listOf([title, ...(state === 'done' ? [t(K.done)] : isNew ? [t(K.isNew)] : [])])} onClick={(event) => enter(stop, event.currentTarget)}>
                    <ActivityCover activity={activity} plain className="world-cover" />
                    <Drawing svg={RINGS[activity.mastery && state !== 'done' ? 'mastery' : state]} className="world-ring" />
                    <span className="world-sign">
                      <Icon name={activity.mastery ? 'trophy' : state === 'done' ? 'check' : 'play'} />
                    </span>
                    {isNew && <NewSign className="world-new" />}
                  </button>
                  {state === 'done' && <Stars value={stars} size="sm" className="world-stars" />}
                  <span className="world-title">{t(activity.title)}</span>
                </li>
              );
            })}
          </ol>
          {back && turn(back, false)}
          {on && turn(on, true)}
          {dots !== null && (
            <div className="world-dots" style={{ left: dots }}>
              <PagerDots count={pages} index={page} onChange={setTurned} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
