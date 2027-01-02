import { useEffect, useMemo, useRef, type CSSProperties, type PointerEvent } from 'react';
import { Drawing, Icon, Img, mapPropSvg } from '@zero1/art';
import type { Mission } from '@zero1/core';
import { CharacterView, useFileUrl } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { NewBall, WorldPicture } from '@zero1/player';
import { BRIDGES, CLASS_PLACES, MAP_HEIGHT, mapWidth, MAP_WIDTH, ISLANDS, placeOf, ROUTES, SIGHTS, STORY_PLACES, type Box, type Sight } from '@zero1/player/world/map.ts';
import { useApp, useProgress } from '@zero1/runtime';
import { ToyButton } from '@zero1/ui';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useMusic, useSpeak } from '../../app/sound.ts';
import { CLASSROOM, useLibraryContent, useMade, useSuggestions, useWorlds, type Made, type WorldProgress } from '../../parts/activities.ts';
import { CoverOf, wayTo } from '../../parts/Playable.tsx';
import { usePlayer } from '../../parts/players.ts';
import { ScreenHead } from '../../parts/ScreenHead.tsx';
import { K, NEW_GAMES } from './strings.ts';
import './map.css';

const at = ([left, top, width]: Box): CSSProperties => ({ '--x': left, '--y': top, '--w': width }) as CSSProperties;

/** The sea with all worlds on it. */
export function Screen() {
  const app = useApp();
  const library = useLibraryContent();
  const player = usePlayer();
  const { t } = useLocale();
  const go = useGo();
  const speak = useSpeak();
  const worlds = useWorlds();
  const missionsDone = useProgress((state) => state.missionsDone);
  const lastWorld = useProgress((state) => state.attempts.findLast((attempt) => attempt.worldId)?.worldId);
  const [suggestion] = useSuggestions(1);
  useMusic('home');

  const missions = library.missions().filter((mission) => mission.status === 'published').slice(0, STORY_PLACES.length);
  const extras = worlds.filter(({ world }) => !ISLANDS[world.id]).map(({ world }) => world.id);
  const news = useMade().filter(({ isNew }) => isNew);
  // The companion waits where somebody has made something new, otherwise where it goes on.
  const invited = news.length > 0 ? CLASSROOM : (suggestion?.activity.worldId ?? lastWorld ?? worlds[0]?.world.id);

  const view = useRef<HTMLDivElement>(null);
  const isReady = player !== null;
  useEffect(() => {
    if (!isReady) return;
    view.current?.querySelector('[data-invited]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    void speak(K.where);
    // Said once, when the map opens.
  }, [isReady]);
  if (!player) return null;

  const visit = ({ world, count }: WorldProgress, origin: Element) => {
    if (count === 0 && world.id !== CLASSROOM) {
      app.audio.sfx('close');
      return void speak(K.asleep);
    }
    app.audio.sfx('whoosh');
    void go(paths.world(world.id), { origin });
  };

  return (
    <main className="map">
      <div className="map-view" data-plan ref={view}>
        <div className="map-sea" style={{ '--map-w': mapWidth(extras.length) } as CSSProperties}>
          <div className="map-board">
            <Water />
            {SIGHTS.map((sight, index) => (
              <Floating key={index} sight={sight} />
            ))}
            {worlds.map((entry) => (
              <Place
                key={entry.world.id}
                entry={entry}
                box={placeOf(entry.world.id, extras.indexOf(entry.world.id))}
                guide={entry.world.id === invited ? player.companion : null}
                onVisit={visit}
              />
            ))}
            {missions.map((mission, index) => (
              <Story
                key={mission.id}
                mission={mission}
                box={STORY_PLACES[index]}
                done={missionsDone.includes(mission.id)}
                onOpen={(origin) => {
                  app.audio.sfx('open');
                  void go(paths.story(mission.id, paths.worlds), { origin });
                }}
              />
            ))}
            {news.slice(0, CLASS_PLACES.length).map((made, index) => (
              <NewInClass
                key={made.id}
                made={made}
                box={CLASS_PLACES[index]}
                onOpen={(origin) => {
                  app.audio.sfx('open');
                  void go(wayTo(made, paths.worlds), { origin });
                }}
              />
            ))}
          </div>
        </div>
      </div>
      <ScreenHead
        home
        onBack={(origin) => void go(paths.home, { origin, direction: 'out' })}
        beside={
          <ToyButton icon="grid" color="white" className="map-all" onClick={(event) => void go(paths.browse, { origin: event })}>
            {t(K.allGames)}
          </ToyButton>
        }
        title={t(K.where)}
        className="map-head"
      />
    </main>
  );
}

/** Routes and bridges, below everything else. */
function Water() {
  return (
    <>
      <svg className="map-routes" viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} aria-hidden>
        {ROUTES.map((route) => (
          <path key={route} d={route} />
        ))}
      </svg>
      {BRIDGES.map(([x0, y0, x1, y1]) => {
        // The walkway of the picture runs from (44, 118) to (476, 118) in its box of 520 by 184.
        const scale = Math.hypot(x1 - x0, y1 - y0) / 432;
        const turn = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
        return (
          <Drawing
            key={x0}
            svg={mapPropSvg('bridge')}
            className="map-thing"
            style={{ ...at([x0 - 44 * scale, y0 - 118 * scale, 520 * scale]), transformOrigin: '8.46% 64.1%', rotate: `${turn}deg` }}
          />
        );
      })}
    </>
  );
}

/** Boats, clouds and animals. They only decorate, and they like to be tickled. */
function Floating({ sight }: { sight: Sight }) {
  const { audio } = useApp();
  const tickle = (event: PointerEvent<HTMLImageElement>) => {
    if (document.documentElement.dataset.motion === 'reduced') return;
    audio.sfx(sight.sound);
    event.currentTarget.animate([{ transform: 'none' }, { transform: 'translateY(-22%) rotate(-7deg) scale(1.12)' }, { transform: 'none' }], {
      duration: 700,
      easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    });
  };
  return (
    <span className="map-thing" data-movement={sight.movement} style={{ ...at(sight.box), '--late': `${-(sight.box[0] % 7)}s` } as CSSProperties}>
      <Drawing svg={mapPropSvg(sight.name)} onPointerDown={tickle} />
    </span>
  );
}

interface PlaceProps {
  entry: WorldProgress;
  box: Box;
  /** Who stands here and invites the child. */
  guide: string | null;
  onVisit(entry: WorldProgress, origin: Element): void;
}

function Place({ entry, box, guide, onVisit }: PlaceProps) {
  const { world, done, count, fresh } = entry;
  const { t, tn, n, listOf, dir } = useLocale();
  const isAsleep = count === 0 && world.id !== CLASSROOM;
  const name = t(world.name);
  const progress = count > 0 ? t(K.progress, { name, done: n(done), count: n(count) }) : name;
  return (
    <button
      type="button"
      className="map-place"
      style={at(box)}
      data-invited={guide !== null || undefined}
      aria-label={fresh > 0 ? listOf([progress, tn(NEW_GAMES, fresh)]) : progress}
      onClick={(event) => onVisit(entry, event.currentTarget)}
    >
      <WorldPicture world={world} isAsleep={isAsleep} />
      {guide && <CharacterView id={guide} expression="waving" className="map-guide" />}
      <span className="map-name" dir={dir}>
        {count > 0 && <ZeroRing share={done / count} />}
        {name}
        {fresh > 0 && <NewBall count={fresh} className="map-new" />}
      </span>
    </button>
  );
}

/** A Zero that fills up with everything a child has done. */
function ZeroRing({ share }: { share: number }) {
  if (share >= 1) return <Icon name="star" className="map-full" />;
  return (
    <svg className="map-ring" viewBox="0 0 28 32" aria-hidden>
      <ellipse cx="14" cy="16" rx="10" ry="12" pathLength="100" />
      {share > 0 && <ellipse cx="14" cy="16" rx="10" ry="12" pathLength="100" strokeDasharray={`${share * 100} 100`} />}
    </svg>
  );
}

/** Somebody has made this for the class. One tap begins it. */
function NewInClass({ made, box, onOpen }: { made: Made; box: Box; onOpen(origin: Element): void }) {
  const { t } = useLocale();
  return (
    <button type="button" className="map-made" style={at(box)} aria-label={t(K.newInClass, { title: t(made.title) })} onClick={(event) => onOpen(event.currentTarget)}>
      <CoverOf what={made} plain />
    </button>
  );
}

/** Somebody needs help: the beginning of a story. */
function Story({ mission, box, done, onOpen }: { mission: Mission; box: Box; done: boolean; onOpen(origin: Element): void }) {
  const { t, dir } = useLocale();
  const { url } = useFileUrl(mission.cover);
  const speaker = useMemo(() => {
    for (const scene of mission.scenes) if (scene.type === 'dialogue' && scene.lines[0]) return scene.lines[0].speaker;
    return 'zero';
  }, [mission]);
  return (
    <button type="button" className="map-story" style={at(box)} data-done={done || undefined} aria-label={t(K.helpWanted, { title: t(mission.title) })} onClick={(event) => onOpen(event.currentTarget)}>
      <span className="map-story-ring">{url ? <Img src={url} alt="" /> : <CharacterView id={speaker} expression={done ? 'happy' : 'surprised'} />}</span>
      <span className="map-name" dir={dir}>
        {done && <Icon name="star" className="map-full" />}
        {t(mission.title)}
      </span>
    </button>
  );
}
