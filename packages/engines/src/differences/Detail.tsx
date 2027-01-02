import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Drawing } from '@zero1/art';
import { useMarks, useShownSteps, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { RING } from './drawings.ts';
import { Glass, type GlassHandle } from './Glass.tsx';
import { hop } from './hop.ts';
import { goToNeighbour } from './keys.ts';
import { circleOf, FINGER, Landscape, Quarter, squareOf } from './Landscape.tsx';
import { planBench } from './layout.ts';
import type { DetailRound, DifferencesConfig } from './logic.ts';
import { bestPoint, useAllThere, useLooks } from './looks.ts';
import { Porthole } from './Porthole.tsx';
import { S } from './strings.ts';
import { useJoy, useStill } from './useRound.ts';

/** Further than this, a finger is dragging and no longer tapping. */
const SLIP = 9;
/** How much larger things are under the glass. */
const ZOOM = 1.7;

interface Hold {
  id: number;
  start: { x: number; y: number };
  /** From the finger to the middle of the lens. */
  offset: { x: number; y: number };
  isOnGlass: boolean;
  isDrag: boolean;
}

export function Detail({ round, env, api }: StageProps<DifferencesConfig, DetailRound>) {
  const { placeId, marks, target, radius, points, isTricky, turns } = round;
  const { t, n, spoken } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  const { picture, rim, porthole, question, album, lens, home: rest } = planBench(size);
  const { width, height } = picture;
  const things = useMemo(() => round.things.map((thing, at) => ({ ...thing, at })), [round]);
  const wanted = things[target];
  const wantedResource = env.resource(wanted.id);

  const looks = useLooks([wantedResource]);
  const point = useMemo(() => looks && bestPoint(looks(wantedResource), points, radius, isTricky), [looks, wantedResource, points, radius, isTricky]);
  const isThere = useAllThere(stage, point !== undefined && width > 1);

  const [isFound, setFound] = useState(false);
  const isShown = useShownSteps(1, 0, env) > 0 || isFound;
  const isActive = !env.paused && !env.reveal && !isFound && isThere;
  const signs = useMarks(env.speed);
  /** The first hint leaves only two of the marked places. */
  const left = useMemo(() => (marks.length > 2 ? [target, marks.find((at) => at !== target)!] : marks), [marks, target]);
  const open = env.hint > 0 && marks.length > 0 ? left : marks;
  /** Without marks to take away, a quarter of the picture shines. */
  const isQuarter = env.hint > 0 && left.length === marks.length;

  const name = t(wantedResource?.name);
  useJoy(isFound, async () => wantedResource && (await api.sayResource(wantedResource)), stage, things, env, api);
  useStill(stage, env.held);
  const tell = useEffectEvent(() => void api.say(spoken(S.here, { name: spoken(wantedResource?.name) })));
  useEffect(() => {
    if (isShown && env.reveal && !env.held) tell();
  }, [isShown, env.reveal, env.held]);

  /* ---------- The glass ---------- */

  const scene = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const glass = useRef<GlassHandle>(null);
  const hold = useRef<Hold | null>(null);
  /** It lies in its corner until somebody takes it. */
  const [isHeld, setHeld] = useState(false);
  const [isTouched, setTouched] = useState(false);
  /** Counted from the corner of the picture, like everything that happens there. */
  const home = { x: rest.x - album.x - rim, y: rest.y - album.y - rim };
  const aim = (x: number, y: number) => {
    glass.current?.moveTo(x, y);
    // Under the lens lies the same picture, larger, with the same point in the middle.
    if (view.current) view.current.style.transform = `translate(${lens * 0.53 - x * ZOOM}px, ${lens * 0.53 - y * ZOOM}px) scale(${ZOOM})`;
  };
  const goHome = () => {
    hold.current = null;
    setHeld(false);
    aim(home.x, home.y);
  };
  useEffect(() => {
    if (hold.current) return;
    const at = isShown ? squareOf(wanted, width, height) : null;
    const spot = at && point ? { x: at.left + at.side * (point.x + 0.5), y: at.top + at.side * (point.y + 0.5) } : home;
    aim(spot.x, spot.y);
    glass.current?.show(true);
    // The glass is moved by hand; this only puts it down again after the stage has got another size, or at the end.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, isShown, point]);

  const pointOf = ({ clientX, clientY }: { clientX: number; clientY: number }) => {
    const box = scene.current!.getBoundingClientRect();
    return { x: ((clientX - box.left) / box.width) * width, y: ((clientY - box.top) / box.height) * height };
  };

  const answer = (at: number | null) => {
    if (!isActive) return;
    if (at === target) {
      setFound(true);
      hold.current = null;
      setHeld(false);
      api.attempt({ question: 'place', correct: true, resourceId: wanted.id });
      api.announce(t(S.here, { name }));
      api.sparkle(scene.current!.querySelector('[data-target]'));
      return;
    }
    if (at !== null) hop(stage.current, at, env);
    goHome();
    if (!env.reducedMotion) glass.current?.shake(env.speed);
    api.announce(t(S.notHere));
    // Nobody is wrong who only touched the meadow.
    if (at === null) return api.sfx('bump');
    signs.flash(`${at}`, 'retry');
    void api.say(S.notHere);
    api.attempt({ question: 'place', correct: false, resourceId: wanted.id });
  };

  /** The place that is meant by a point, or null. */
  const placeAt = ({ x, y }: { x: number; y: number }): number | null => {
    const candidates = open.length > 0 ? open.map((at) => things[at]) : things;
    let [best, nearest]: [number | null, number] = [null, Infinity];
    for (const thing of candidates) {
      const { left, top, side } = squareOf(thing, width, height);
      const half = Math.max(side / 2, FINGER / 2);
      const [dx, dy] = [Math.abs(x - left - side / 2), Math.abs(y - top - side / 2)];
      if (dx > half || dy > half || Math.hypot(dx, dy) >= nearest) continue;
      [best, nearest] = [thing.at, Math.hypot(dx, dy)];
    }
    // Between two neighbours, whoever points at the detail itself is right.
    if (best !== target && point && candidates.includes(wanted)) {
      const { left, top, side } = squareOf(wanted, width, height);
      if (Math.hypot(x - left - side * (point.x + 0.5), y - top - side * (point.y + 0.5)) <= radius * side) return target;
    }
    return best;
  };

  const press = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || !isActive || hold.current) return;
    const at = pointOf(event);
    const isOnGlass = Math.hypot(at.x - home.x, at.y - home.y) < lens * 0.75 || Math.hypot(at.x - home.x - lens * 0.75, at.y - home.y - lens * 0.75) < lens * 0.45;
    if (!isOnGlass && (at.x < 0 || at.y < 0 || at.x > width || at.y > height)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    // Whoever takes the glass keeps it where it was taken. On the picture it comes to the finger, and a little above it.
    const offset = isOnGlass ? { x: home.x - at.x, y: home.y - at.y } : { x: 0, y: event.pointerType === 'touch' ? -lens * 0.62 : 0 };
    hold.current = { id: event.pointerId, start: at, offset, isOnGlass, isDrag: false };
    setTouched(true);
    if (isOnGlass) {
      setHeld(true);
      api.sfx('pick');
    }
  };
  const move = (event: PointerEvent<HTMLElement>) => {
    const held = hold.current;
    if (!held || held.id !== event.pointerId || !isActive) return;
    const at = pointOf(event);
    if (!held.isDrag && Math.hypot(at.x - held.start.x, at.y - held.start.y) < SLIP) return;
    held.isDrag = true;
    if (!isHeld) setHeld(true);
    aim(at.x + held.offset.x, at.y + held.offset.y);
  };
  const release = (event: PointerEvent<HTMLElement>) => {
    const held = hold.current;
    if (!held || held.id !== event.pointerId) return;
    hold.current = null;
    const at = pointOf(event);
    if (!isActive || event.type === 'pointercancel' || (!held.isDrag && held.isOnGlass)) return goHome();
    const spot = held.isDrag ? { x: at.x + held.offset.x, y: at.y + held.offset.y } : at;
    // Beside the picture: somebody changed their mind.
    if (spot.x < 0 || spot.y < 0 || spot.x > width || spot.y > height) return goHome();
    aim(spot.x, spot.y);
    answer(placeAt(spot));
  };

  return (
    <div
      ref={stage}
      className="df-stage df-bench"
      style={{ '--z1-speed': env.speed } as CSSProperties}
      dir="ltr"
      data-loading={!isThere || undefined}
      data-waiting={(!isTouched && isActive && !env.reducedMotion) || undefined}
      onKeyDown={goToNeighbour}
      onPointerDown={press}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {width > 1 && (
        <>
          <div className="df-question" style={{ left: question.x, top: question.y }} role="img" aria-label={`${t(S.detail)}: ${name}`}>
            {point && <Porthole size={porthole} picture={picture} placeId={placeId} things={things} target={wanted} point={point} radius={radius} turns={isShown || env.hint > 0 ? 0 : turns} resource={env.resource} />}
          </div>
          <div className="df-album" style={{ left: album.x, top: album.y, padding: rim, '--rim': `${rim}px` } as CSSProperties}>
            <div ref={scene} className="df-window" role="group" aria-label={t(S.picture)} data-active={isActive || undefined} style={{ width, height }}>
              <Landscape place={env.resource(placeId ?? '')} things={things} resource={env.resource} width={width} height={height}>
                {isQuarter && !isShown && <Quarter thing={wanted} />}
                {!isShown && marks.map((at) => <span key={at} className="df-mark" data-mark={at} data-out={!open.includes(at) || undefined} data-state={signs.of(`${at}`)} style={circleOf(things[at], width, height, 1)} />)}
                {env.hint > 1 && !isShown && <span className="df-halo" style={circleOf(wanted, width, height, 1.25)} />}
                <span className="df-spot" data-target={target} data-found={isShown || undefined} style={circleOf(wanted, width, height, 1.16)}>
                  {isShown && <Drawing svg={RING} className="df-ring" />}
                </span>
                {(open.length > 0 ? open.map((at) => things[at]) : things).map((thing, i) => {
                  const { left, top, side } = squareOf(thing, width, height);
                  return (
                    <button
                      key={thing.at}
                      type="button"
                      className="df-key"
                      data-key={thing.at}
                      aria-label={t(S.place, { n: n(i + 1), name: t(env.resource(thing.id)?.name) })}
                      style={{ left, top, width: side, height: side }}
                      onFocus={(event) => {
                        if (!event.currentTarget.matches(':focus-visible') || !isActive) return;
                        setHeld(true);
                        setTouched(true);
                        aim(left + side / 2, top + side / 2);
                      }}
                      onBlur={() => isActive && !hold.current && goHome()}
                      onClick={() => answer(thing.at)}
                    />
                  );
                })}
              </Landscape>
              <Glass ref={glass} lens={lens} isInviting={!isTouched && !isShown && !env.reducedMotion}>
                {isHeld && (
                  <div ref={view} className="df-under-glass">
                    <Landscape place={env.resource(placeId ?? '')} things={things} resource={env.resource} width={width} height={height} />
                  </div>
                )}
              </Glass>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
