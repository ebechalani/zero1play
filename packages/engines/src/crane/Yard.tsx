import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { Drawing, Icon } from '@zero1/art';
import { FitText, isKeyClick, Picture, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { CAB, MAGNET, POST } from './drawings.ts';
import type { CraneRound } from './logic.ts';
import { FRAME, type Box } from './room.ts';
import { S } from './strings.ts';
import type { Crane, Motion } from './useCrane.ts';
import { nextTo, spotOf, type Direction } from './world.ts';

interface YardProps {
  round: CraneRound;
  env: StageEnv;
  api: StageApi;
  crane: Crane;
  box: Box;
  cell: number;
}

const TOWARDS: Record<Direction, [number, number]> = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
/** A click so soon after a finger was the same touch. */
const ECHO = 600;
/** How high the magnet hangs above a place, in shares of it: with a thing, without one, and in its corner up there. */
const HANGS = { holding: 0, free: -0.28, waiting: -0.32 } as const;

export function Yard({ round, env, api, crane, box, cell }: YardProps) {
  const { t, n } = useLocale();
  const { cols, rows, posts, things } = round;
  const { places, held, heading, at, aim, motion, advice, isHome, isDone } = crane;
  const land = useRef<HTMLDivElement>(null);
  const spot = (place: number, more?: object) => {
    const { x, y } = spotOf(round, place);
    return { '--x': x, '--y': y, ...more } as CSSProperties;
  };

  /* ---------- Fingers ---------- */

  const finger = useRef<{ id: number; place: number } | null>(null);
  const touchedAt = useRef(-Infinity);
  /** Null: outside of all places. */
  const placeAt = ({ clientX, clientY }: PointerEvent, isLoose = false): number | null => {
    const { left, top, width, height } = land.current!.getBoundingClientRect();
    let [x, y] = [Math.floor(((clientX - left) / width) * cols), Math.floor(((clientY - top) / height) * rows)];
    if (isLoose) [x, y] = [Math.min(cols - 1, Math.max(0, x)), Math.min(rows - 1, Math.max(0, y))];
    return x < 0 || y < 0 || x >= cols || y >= rows ? null : y * cols + x;
  };
  const touch = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || finger.current) return;
    touchedAt.current = event.timeStamp;
    const place = placeAt(event);
    if (place === null) return crane.honk();
    const thing = places.indexOf(place);
    // Beside the things a finger leads as well, as soon as something hangs on the magnet.
    if (thing < 0 && held === null) return crane.lead(place);
    event.currentTarget.setPointerCapture(event.pointerId);
    finger.current = { id: event.pointerId, place };
    if (thing < 0) return crane.lead(place);
    if (thing === held) return api.sfx('pick');
    void api.sayResource(env.resource(things[thing].id)!);
    crane.send(thing, true);
  };
  const lead = (event: PointerEvent) => {
    if (finger.current?.id !== event.pointerId) return;
    const place = placeAt(event, true)!;
    if (place === finger.current.place) return;
    finger.current.place = place;
    crane.lead(place);
  };
  const letGo = (event: PointerEvent) => {
    if (finger.current?.id === event.pointerId) finger.current = null;
  };
  // A thing that has arrived stays there, even if the finger moves on.
  useEffect(() => {
    if (held === null && heading === null) finger.current = null;
  }, [held, heading]);

  /* ---------- What moves by itself for a moment ---------- */

  const yard = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (motion.key > 0 && !env.reducedMotion) act(yard.current!, motion, held);
  }, [motion]);
  useEffect(() => {
    if (motion.kind !== 'land') return;
    api.sparkle(yard.current!.querySelector('[data-landed]'));
  }, [motion, api]);

  /* ---------- What is seen ---------- */

  const { x, y } = at === null ? { x: 0, y: 0 } : { ...spotOf(round, at), ...(isDone && { y: 0 }) };
  const hangs = held !== null || heading !== null ? HANGS.holding : at === null || isDone ? HANGS.waiting : HANGS.free;
  const looks = motion.kind === 'step' || motion.kind === 'bump' ? TOWARDS[motion.direction!] : [0, 0.6];
  const face = isDone || motion.kind === 'land' || motion.kind === 'honk' ? 'happy' : motion.kind === 'bump' ? 'surprised' : 'calm';
  const isTarget = advice !== null && advice.showsPlace;
  const trail = isTarget ? advice.way.reduce<number[]>((way, direction) => [...way, nextTo(round, way.at(-1) ?? places[advice.thing], direction)!], []).slice(0, -1) : [];
  const landed = motion.kind === 'land' && at !== null ? places.indexOf(at) : -1;
  return (
    <div
      ref={yard}
      className="cr-yard"
      role="group"
      aria-label={t(S.yard)}
      style={{ left: box.x, top: box.y, width: box.width, height: box.height, '--c': `${cell}px`, '--ms': `${Math.round(motion.ms)}ms`, '--top': FRAME.top, '--side': FRAME.side } as CSSProperties}
      onPointerDown={touch}
      onPointerMove={lead}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      <i className="cr-shadow" />
      <i className="cr-wall" />
      <i className="cr-pillar" />
      <i className="cr-pillar" data-right />
      <div className="cr-land">
        {Array.from({ length: cols * rows }, (_, place) => (
          <i key={place} className="cr-tile" data-right={places.some((other, i) => other === place && isHome(i) && i !== held) || undefined} data-aim={place === aim || undefined} style={spot(place)} />
        ))}
      </div>
      {/* The cable hangs behind the things, so it never hides one. The magnet is in front of them. */}
      <Hoist x={x} y={y + hangs}>
        <i className="cr-cable" />
      </Hoist>
      <div ref={land} className="cr-land" style={{ width: cols * cell, height: rows * cell }}>
        {trail.map((place, i) => (
          <i key={`way${place}`} className="cr-dot" style={spot(place, { animationDelay: `calc(${i} * 140ms / var(--z1-speed, 1))` })} />
        ))}
        {isTarget && (
          <span key={`${advice.thing}-${advice.to}`} className="cr-place" style={spot(advice.to)}>
            <Picture resource={env.resource(things[advice.thing].id)} silhouette still alt="" />
          </span>
        )}
        {posts.map((place) => (
          <span key={`post${place}`} className="cr-post" data-place={place} style={spot(place, { zIndex: spotOf(round, place).y * 2 + 2 })}>
            <Drawing svg={POST} />
          </span>
        ))}
        {things.map(({ id }, i) => {
          const resource = env.resource(id);
          const { x, y } = spotOf(round, places[i]);
          const name = t(resource?.name);
          return (
            <button
              key={id}
              type="button"
              className="cr-thing"
              aria-label={[t(S.at, { name, x: n(x + 1), y: n(y + 1) }), isHome(i) && t(S.home, { name })].filter(Boolean).join('. ')}
              aria-pressed={i === held}
              data-thing={i}
              data-place={places[i]}
              data-held={i === held || undefined}
              data-right={(isHome(i) && i !== held) || undefined}
              data-landed={i === landed || undefined}
              data-hint={(advice?.thing === i && i !== held) || undefined}
              style={spot(places[i], { zIndex: i === held ? 40 : y * 2 + 2, '--i': i })}
              onClick={(event) => {
                if (!isKeyClick(event) && event.timeStamp - touchedAt.current < ECHO) return;
                void api.sayResource(resource!);
                crane.send(i);
              }}
            >
              <span className="cr-pop">
                <span className="cr-body">
                  <span className="cr-hang">
                    <Picture resource={resource} alt="" />
                    {env.showWords && <FitText className="cr-word">{name}</FitText>}
                  </span>
                </span>
              </span>
              <Icon name="check" className="cr-check" />
            </button>
          );
        })}
      </div>
      <i className="cr-beam" />
      <Hoist
        x={x}
        y={y + hangs}
        cab={
          <div className="cr-cab" data-face={face} style={{ '--look-x': looks[0], '--look-y': looks[1] } as CSSProperties}>
            <Drawing svg={CAB} />
            <i className="cr-eye" />
            <i className="cr-eye" data-right />
          </div>
        }
      >
        <span className="cr-magnet">
          <Drawing svg={MAGNET} />
        </span>
      </Hoist>
    </div>
  );
}

/** Runs along the beam and lets something down. What is above the lower edge of the beam cannot be seen. */
const Hoist = ({ x, y, cab, children }: { x: number; y: number; cab?: ReactNode; children: ReactNode }) => (
  <div className="cr-carriage" style={{ '--x': x } as CSSProperties}>
    <div className="cr-shaft">
      <div className="cr-hoist" style={{ '--y': y } as CSSProperties}>
        {children}
      </div>
    </div>
    {cab}
  </div>
);

/** A thing swings when it is carried, and wobbles when somebody bumps into it. */
function act(yard: HTMLElement, { kind, direction, ms, against }: Motion, held: number | null) {
  const body = (selector: string) => yard.querySelector<HTMLElement>(selector);
  const magnet = body('.cr-magnet');
  const load = held === null ? null : body(`[data-thing="${held}"] .cr-body`);
  if (kind === 'step' && (direction === 'left' || direction === 'right')) {
    const lean = direction === 'right' ? 1 : -1;
    const swing = [{ rotate: '0deg' }, { rotate: `${7 * lean}deg`, offset: 0.25 }, { rotate: `${-5 * lean}deg`, offset: 0.6 }, { rotate: `${2 * lean}deg`, offset: 0.82 }, { rotate: '0deg' }];
    for (const part of [magnet, load]) part?.animate(swing, { duration: ms * 3, easing: 'ease-in-out' });
  }
  if (kind !== 'bump') return;
  const [x, y] = TOWARDS[direction!];
  const push = [{ translate: '0 0' }, { translate: `${x * 13}% ${y * 13}%`, offset: 0.3, easing: 'ease-out' }, { translate: `${x * -4}% ${y * -4}%`, offset: 0.65 }, { translate: '0 0' }];
  load?.animate(push, { duration: ms, easing: 'ease-in' });
  body('.cr-magnet')?.animate(push, { duration: ms, easing: 'ease-in' });
  const giggle = [0, 9, -8, 7, -6, 4, 0].map((turn, i) => ({ rotate: `${turn}deg`, scale: i % 2 ? '1.06 0.94' : '1 1' }));
  const other = !against ? null : 'thing' in against ? body(`[data-thing="${against.thing}"] .cr-body`) : body(`.cr-post[data-place="${against.post}"] img`);
  other?.animate(giggle, { duration: ms * 1.9, delay: ms * 0.22 });
  if (against && 'thing' in against) load?.animate(giggle, { duration: ms * 1.6, delay: ms * 0.7 });
}
