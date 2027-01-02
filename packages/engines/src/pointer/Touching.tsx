import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { createRng } from '@zero1/core';
import { Caption, heard, Picture, STEP, useEnding, useGameLoop, useLater, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Invite, useInvite } from './Invite.tsx';
import { focusNear, noRepeat, useArrows } from './keys.ts';
import type { PointerConfig } from './logic.ts';
import type { TouchRound } from './plan.ts';
import { S } from './strings.ts';
import { call, enter, meant, poseOf, walk, type Room, type Walker } from './wander.ts';

/** What makes the levels: the share of the stage for each friend, its speed, and how near a touch has to be. */
const LEVELS = { 1: { share: 0.3, pace: 0.32, reach: 1.15 }, 2: { share: 0.2, pace: 0.62, reach: 0.8 }, 3: { share: 0.14, pace: 1.05, reach: 0.62 } };
/** Milliseconds between the landing of a friend and whatever comes next. */
const LANDED = 350;
/** Whoever comes home adds a note to the tune. */
const TUNE = [60, 64, 67, 72, 76, 79, 84, 79, 76, 79, 84, 88];

type FromStage = Pick<StageProps<PointerConfig, TouchRound>, 'round' | 'roundIndex' | 'env' | 'api'>;

/** Friends wander over the stage. Whoever is touched jumps, says its name and goes home to the shelf. */
export function Touching({ round, roundIndex, env, api }: FromStage) {
  const { t } = useLocale();
  const { share, pace, reach } = LEVELS[env.difficulty];
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const ripple = useRef<HTMLSpanElement>(null);
  const { width, height } = useStageSize(field);
  const size = Math.max(64, Math.min(Math.sqrt((width * height * share) / round.atOnce) * env.scale, height * 0.66, width * 0.44, 280 * env.scale));
  const room: Room = { width, height, size };

  /** Friends are known by their place in the round. */
  const [caught, setCaught] = useState<number[]>([]);
  const [home, setHome] = useState<number[]>([]);
  /** Their places on the shelf, as soon as they sit there. */
  const [landed, setLanded] = useState<number[]>([]);
  const { later } = useLater(env.held);
  const newest = useRef(-1);
  const present = round.friends.map((_, key) => key).slice(0, home.length + round.atOnce).filter((key) => !home.includes(key));
  const [deeds, setDeeds] = useState(0);
  const isInviting = useInvite(env, roundIndex === 0, deeds) && caught.length < round.friends.length;

  const rng = useRef(createRng(round.seed));
  const walkers = useRef(new Map<number, Walker>());
  const bodies = useRef(new Map<number, HTMLButtonElement>());
  /** Where a friend stood when it left for home. */
  const leftFrom = useRef(new Map<number, DOMRect>());
  const lost = useRef<DOMRect | null>(null);

  const draw = () => {
    for (const [key, walker] of walkers.current) {
      const body = bodies.current.get(key);
      if (!body) continue;
      const { left, top, lift, tilt } = poseOf(walker, room);
      body.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
      const lean = body.firstElementChild as HTMLElement;
      lean.style.transform = `translateY(${(-lift * size).toFixed(1)}px) rotate(${tilt.toFixed(2)}deg)`;
      body.style.setProperty('--facing', String(walker.facing));
    }
  };
  useLayoutEffect(() => {
    if (width === 0) return;
    for (const key of walkers.current.keys()) if (!present.includes(key)) walkers.current.delete(key);
    for (const key of present) if (!walkers.current.has(key)) walkers.current.set(key, enter(round.friends[key].gait, [...walkers.current.values()], room, rng.current));
    draw();
  });
  // The friend that had the keyboard is gone: the next one gets it.
  useLayoutEffect(() => {
    if (!lost.current || caught.length === home.length + present.length) return;
    focusNear(field.current, lost.current.x + lost.current.width / 2, lost.current.y + lost.current.height / 2);
    lost.current = null;
  }, [caught, home, present.length]);

  useGameLoop({
    runs: !env.paused && !env.reducedMotion && width > 0,
    speed: env.speed,
    step() {
      const all = [...walkers.current];
      const others = all.map(([, walker]) => walker);
      for (const [key, walker] of all) {
        // Whoever was caught, or was chosen with the keys, waits.
        if (!caught.includes(key) && bodies.current.get(key) !== document.activeElement) walk(walker, others, room, pace, rng.current, STEP);
      }
    },
    draw,
  });
  useArrows(root, !env.paused);

  const greet = (key: number) => {
    const body = bodies.current.get(key);
    const { id } = round.friends[key];
    const resource = env.resource(id);
    if (env.paused || caught.includes(key) || !body) return;
    setDeeds(deeds + 1);
    setCaught([...caught, key]);
    // The tune climbs with every friend. Another sound on top of it, and nobody would hear the animal.
    api.attempt({ question: `friend-${key}`, correct: true, resourceId: id, quiet: true });
    api.mascot('happy', 1300);
    api.sparkle(body);
    api.note(TUNE[caught.length % TUNE.length], { instrument: 'marimba', volume: 0.7 });
    newest.current = key;
    const speak = async () => {
      if (!resource) return;
      await api.playSound(resource);
      // Somebody else is greeted by now, and this name would cut off the voice of that one.
      if (newest.current !== key) return;
      await api.sayResource(resource);
    };
    const goHome = () => {
      const { current } = bodies;
      if (current.has(key)) leftFrom.current.set(key, current.get(key)!.getBoundingClientRect());
      setHome((before) => [...before, key]);
    };
    void heard(speak(), env.speed).then(() => later(goHome, 0));
  };

  const land = (place: number) => {
    api.sfx('collect');
    later(() => setLanded((before) => (before.includes(place) ? before : [...before, place])), LANDED / env.speed);
  };

  const touch = (event: PointerEvent<HTMLElement>) => {
    if (env.paused || event.button > 0) return;
    const box = field.current!.getBoundingClientRect();
    const [x, y] = [event.clientX - box.x, event.clientY - box.y];
    const waiting = new Map([...walkers.current].filter(([key]) => !caught.includes(key)));
    const key = meant(waiting, room, x, y, reach);
    if (key !== undefined) return greet(key);
    // Nobody is near, but they are curious: one comes to have a look.
    api.sfx('tap');
    setDeeds(deeds + 1);
    ripple.current!.style.translate = `${x}px ${y}px`;
    if (!env.reducedMotion) ripple.current!.animate([{ opacity: 0.9, transform: 'scale(0.2)' }, { opacity: 0, transform: 'scale(1)' }], { duration: 650 / env.speed, easing: 'ease-out' });
    const nearest = waiting.get(meant(waiting, room, x, y, Infinity) ?? -1);
    if (!nearest) return;
    call(nearest, room, x, y);
    // In calm mode nobody walks. It simply stands there now.
    if (env.reducedMotion) [nearest.x, nearest.y] = [nearest.toX, nearest.toY];
  };

  useEnding(caught.length === round.friends.length, landed.length === round.friends.length, env, api);
  const invited = isInviting ? present.find((key) => !caught.includes(key)) : undefined;
  return (
    <div className="ptr-touch" ref={root} style={{ '--speed': env.speed, '--friend': `${size}px` } as CSSProperties} {...noRepeat}>
      <div className="ptr-field" ref={field} onPointerDown={touch}>
        <span className="ptr-ripple" ref={ripple} />
        {width > 0 && present.map((key) => {
          const { id, gait } = round.friends[key];
          const resource = env.resource(id);
          const isCaught = caught.includes(key);
          return (
            <button
              key={key}
              ref={(body) => {
                if (body) bodies.current.set(key, body);
                else bodies.current.delete(key);
              }}
              type="button"
              className="ptr-friend"
              data-choice
              data-friend={key}
              data-caught={isCaught || undefined}
              data-turns={resource?.kind === 'animal' || resource?.kind === 'character' || undefined}
              aria-label={t(resource?.name)}
              disabled={isCaught}
              // A finger is heard by the field around it. This is for keys and screen readers.
              onClick={(event) => {
                if (event.detail !== 0) return;
                lost.current = event.currentTarget.getBoundingClientRect();
                greet(key);
              }}
            >
              <span className="ptr-lean">
                <span className="ptr-face">
                  <Picture resource={resource} alt="" />
                </span>
              </span>
              {gait !== 'fly' && gait !== 'swim' && <i />}
              {isCaught && <Caption>{t(resource?.name)}</Caption>}
              {invited === key && <Invite gesture="tap" size={size * 0.62} style={{ left: '56%', top: '52%' }} />}
            </button>
          );
        })}
      </div>
      <ol className="ptr-shelf" style={{ '--places': round.friends.length } as CSSProperties} aria-label={t(S.shelf)}>
        {round.friends.map((_, place) => (
          <li key={place}>{place < home.length && <Guest key={home[place]} id={round.friends[home[place]].id} from={leftFrom.current.get(home[place])} env={env} api={api} onThere={() => land(place)} />}</li>
        ))}
      </ol>
    </div>
  );
}

/** Who is home still hops for everybody who says hello. */
function Guest({ id, from, env, api, onThere }: { id: string; from: DOMRect | undefined; onThere(): void } & Pick<FromStage, 'env' | 'api'>) {
  const { t } = useLocale();
  const ref = useRef<HTMLButtonElement>(null);
  const resource = env.resource(id);
  useLayoutEffect(() => {
    const box = ref.current!.getBoundingClientRect();
    if (!from || env.reducedMotion) return onThere();
    const [dx, dy] = [from.x + from.width / 2 - box.x - box.width / 2, from.y + from.height / 2 - box.y - box.height / 2];
    const grown = from.width / box.width;
    const flight = ref.current!.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${grown})` },
        { transform: `translate(${dx * 0.45}px, ${Math.min(dy * 0.6, dy) - from.height * 0.35}px) scale(${1 + (grown - 1) * 0.6}) rotate(-10deg)`, offset: 0.5 },
        { transform: 'translate(0, -30%) scale(1.05, 1.1)', offset: 0.85 },
        { transform: 'none' },
      ],
      { duration: 750 / env.speed, easing: 'ease-in-out' },
    );
    flight.finished.then(onThere, () => {});
    return () => flight.cancel();
    // It flies in once. Nothing of this changes later.
  }, []);
  const press = usePress((button) => {
    if (env.paused) return;
    if (resource) void api.sayResource(resource);
    if (!env.reducedMotion) button.animate([{ transform: 'none' }, { transform: 'translateY(-24%) rotate(8deg)' }, { transform: 'none' }], { duration: 420 / env.speed, easing: 'ease-out' });
  });
  return (
    <button ref={ref} type="button" tabIndex={-1} aria-label={t(resource?.name)} {...press}>
      <Picture resource={resource} alt="" />
    </button>
  );
}
