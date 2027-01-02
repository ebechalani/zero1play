import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Drawing } from '@zero1/art';
import { createRng } from '@zero1/core';
import { heard, Picture, STEP, useEnding, useGameLoop, useLater, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { FAR, hidingPlaces, moved, scaleOf, sightOf, toWindow, towards, within, WORLD, zoomAt, type Camera, type Point } from './camera.ts';
import { SPARK } from './drawings.ts';
import { Fetched } from './Fetched.tsx';
import { Invite, useInvite } from './Invite.tsx';
import { useArrows } from './keys.ts';
import type { PointerConfig } from './logic.ts';
import { useSpokenHint } from './moments.ts';
import type { ZoomRound } from './plan.ts';
import { landscape } from './scenes.ts';
import { S } from './strings.ts';
import './zoom.css';

/** One press of a button. */
const CLOSER = 1.75;
/** A finger that moved less than this has tapped. */
const STILL = 9;
const WAYS: Partial<Record<string, [number, number]>> = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

/** Something tiny hides in a wide landscape. Whoever looks closer finds it, goes back out, and looks for the next one. */
export function Zoom({ round, roundIndex, env, api }: Omit<StageProps<PointerConfig, ZoomRound>, 'roundCount'>) {
  const { t, spoken } = useLocale();
  const root = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const land = useRef<HTMLDivElement>(null);
  const things = useRef<HTMLDivElement>(null);
  const compass = useRef<HTMLSpanElement>(null);
  const ripple = useRef<HTMLSpanElement>(null);
  const view = useStageSize(pane);
  const scene = landscape(round.scene);
  const places = useMemo(() => hidingPlaces(scene.spots, round.ids.length + round.others.length, createRng(round.seed)), [scene, round]);
  const { size, near, sparkles, most } = sightOf(view, env.difficulty);

  const [found, setFound] = useState(0);
  /** What was found flies to the glass. Only then the glass asks for the next thing. */
  const [fetched, setFetched] = useState<{ index: number; from: DOMRect } | null>(null);
  const glass = useRef<HTMLSpanElement>(null);
  const shown = fetched?.index ?? found;
  const [deeds, setDeeds] = useState(0);
  const [isHeard, setIsHeard] = useState(false);
  const [shaking, setShaking] = useState<number | null>(null);
  /** How near the child is, in the few steps that change what the buttons say. */
  const [zoom, setZoom] = useState(1);
  /** What is looked for lies outside the window. */
  const [isAway, setIsAway] = useState(false);
  const { later } = useLater(env.held);
  const looksFor = useRef(0);
  const isDone = found >= round.ids.length;
  const target: Point | undefined = isDone ? undefined : places[found];
  const isFull = shown >= round.ids.length;
  const wanted = env.resource(round.ids[Math.min(shown, round.ids.length - 1)]);
  const isInviting = useInvite(env, roundIndex === 0, deeds) && !isDone;
  /** Where the window is narrow, even the view from far does not show everything. Then the arrow says that there is more. */
  const showsWay = isInviting || env.difficulty === 1 || zoom <= 1.02;

  /* ---------- The camera glides from where it is to where it should be ---------- */

  const goal = useRef<Camera>(FAR);
  const camera = useRef<Camera>(FAR);
  const draw = () => {
    if (view.width === 0) return;
    const { x, y } = camera.current;
    const scale = scaleOf(view, camera.current.zoom);
    const transform = `translate(${(view.width / 2 - x * scale).toFixed(2)}px, ${(view.height / 2 - y * scale).toFixed(2)}px) scale(${scale.toFixed(4)})`;
    const isMoving = Math.abs(goal.current.zoom / camera.current.zoom - 1) > 0.002 || Math.hypot(goal.current.x - x, goal.current.y - y) * scale > 0.5;
    for (const layer of [land.current!, things.current!]) {
      layer.style.transform = transform;
      layer.toggleAttribute('data-moving', isMoving);
    }
    things.current!.style.setProperty('--small', String(1 / scale));
    if (!target) return;
    // An arrow at the edge points to what is out of sight.
    const at = toWindow({ x: target.x, y: target.y - size / 2 }, camera.current, view);
    const margin = 34;
    const [cx, cy] = [Math.min(view.width - margin, Math.max(margin, at.x)), Math.min(view.height - margin, Math.max(margin, at.y))];
    const isOut = Math.hypot(at.x - cx, at.y - cy) > 6;
    setIsAway(isOut);
    if (!compass.current) return;
    compass.current.toggleAttribute('data-shown', isOut);
    compass.current.style.transform = `translate(${cx}px, ${cy}px) rotate(${Math.atan2(at.y - cy, at.x - cx)}rad)`;
  };
  const go = (next: Camera, atOnce = false) => {
    goal.current = within(next, view, most);
    if (atOnce || env.reducedMotion) camera.current = goal.current;
    setZoom(goal.current.zoom);
    draw();
  };
  useLayoutEffect(() => {
    goal.current = within(goal.current, view, most);
    if (env.reducedMotion) camera.current = goal.current;
    draw();
  });
  useGameLoop({
    runs: !env.paused && !env.reducedMotion,
    speed: env.speed,
    step: () => (camera.current = towards(camera.current, goal.current, 1 - Math.exp(-STEP * 9))),
    draw,
  });

  const middle = { x: view.width / 2, y: view.height / 2 };
  const look = (factor: number, point: Point = middle) => {
    if (env.paused) return;
    const before = goal.current.zoom;
    go(zoomAt(goal.current, view, factor, point, most));
    if (goal.current.zoom !== before) api.note(factor > 1 ? 72 : 65, { instrument: 'harp', volume: 0.4 });
    setDeeds((count) => count + 1);
  };
  const wheel = useEffectEvent((event: WheelEvent) => {
    event.preventDefault();
    if (env.paused) return;
    const box = pane.current!.getBoundingClientRect();
    const turn = event.deltaY * (event.deltaMode === 1 ? 24 : 1) * (event.ctrlKey ? 4 : 1);
    go(zoomAt(goal.current, view, Math.exp(-Math.min(160, Math.max(-160, turn)) * 0.0028), { x: event.clientX - box.x, y: event.clientY - box.y }, most));
    setDeeds((count) => count + 1);
  });
  useEffect(() => {
    // React's own listener could not keep the page from scrolling.
    const element = pane.current!;
    const listen = (event: WheelEvent) => wheel(event);
    element.addEventListener('wheel', listen, { passive: false });
    return () => element.removeEventListener('wheel', listen);
  }, []);

  /* ---------- Finding ---------- */

  const ask = (index: number) => void api.say(spoken(S.find, { name: spoken(env.resource(round.ids[index])?.name) }));
  useSpokenHint(env.hint, () => !isDone && ask(found));
  const take = () => {
    if (!target) return;
    const id = round.ids[found];
    const resource = env.resource(id);
    const body = things.current!.querySelector('[data-target]');
    setDeeds(deeds + 1);
    api.attempt({ question: `thing-${found}`, correct: true, resourceId: id });
    api.sparkle(body);
    api.announce(t(S.found, { name: t(resource?.name) }));
    setFound(found + 1);
    if (body && !env.reducedMotion) setFetched({ index: found, from: body.getBoundingClientRect() });
    looksFor.current = found + 1;
    const goOn = () => {
      // Whoever was quicker already hears the name of the next thing, and only that one goes on.
      if (looksFor.current !== found + 1) return;
      if (found + 1 === round.ids.length) setIsHeard(true);
      else ask(found + 1);
    };
    void heard(resource && api.sayResource(resource), env.speed).then(() => later(goOn, 0));
  };
  const tap = (point: Point) => {
    if (env.paused || isDone || !target) return;
    const scale = scaleOf(view, goal.current.zoom);
    const isAt = ({ x, y }: Point) => {
      const at = toWindow({ x, y: y - size / 2 }, goal.current, view);
      return Math.hypot(at.x - point.x, at.y - point.y) < Math.max(36, size * scale * 0.72);
    };
    const isNear = goal.current.zoom >= near * 0.98;
    if (isAt(target)) {
      if (isNear) return take();
      // Too small to be taken: the child comes a step nearer.
      return look(CLOSER, point);
    }
    const other = round.others.findIndex((_, i) => isNear && isAt(places[round.ids.length + i]));
    if (other >= 0) {
      setShaking(other);
      api.attempt({ question: `thing-${found}`, correct: false, resourceId: round.ids[found] });
      return;
    }
    api.sfx('tap');
    setDeeds(deeds + 1);
    ripple.current!.style.translate = `${point.x}px ${point.y}px`;
    if (!env.reducedMotion) ripple.current!.animate([{ opacity: 0.9, transform: 'scale(0.2)' }, { opacity: 0, transform: 'scale(1)' }], { duration: 600 / env.speed, easing: 'ease-out' });
  };

  /* ---------- One finger moves, two fingers pinch ---------- */

  const fingers = useRef(new Map<number, Point>());
  const path = useRef(0);
  const pointOf = (event: PointerEvent): Point => {
    const box = pane.current!.getBoundingClientRect();
    return { x: event.clientX - box.x, y: event.clientY - box.y };
  };
  const span = () => {
    const [a, b] = [...fingers.current.values()];
    return { width: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  const onDown = (event: PointerEvent<HTMLElement>) => {
    if (event.button > 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    if (fingers.current.size === 0) path.current = 0;
    fingers.current.set(event.pointerId, pointOf(event));
  };
  const onMove = (event: PointerEvent<HTMLElement>) => {
    const before = fingers.current.get(event.pointerId);
    if (!before || env.paused || fingers.current.size > 2) return;
    const point = pointOf(event);
    const old = fingers.current.size === 2 ? span() : null;
    fingers.current.set(event.pointerId, point);
    path.current += Math.hypot(point.x - before.x, point.y - before.y);
    if (old) {
      const now = span();
      path.current = Infinity;
      go(moved(zoomAt(goal.current, view, now.width / Math.max(1, old.width), old, most), view, now.x - old.x, now.y - old.y, most), true);
    } else if (path.current > STILL) go(moved(goal.current, view, point.x - before.x, point.y - before.y, most), true);
  };
  const onUp = (event: PointerEvent<HTMLElement>) => {
    if (!fingers.current.delete(event.pointerId) || event.type === 'pointercancel') return;
    if (path.current <= STILL) tap(pointOf(event));
    else setDeeds((count) => count + 1);
  };

  /** Arrows move the landscape. Enter looks closer, takes what lies in the middle, and goes back out when nothing is there. */
  const onKey = (event: KeyboardEvent<HTMLElement>) => {
    const way = WAYS[event.key];
    if (event.target !== event.currentTarget || env.paused) return;
    if (way) go(moved(goal.current, view, way[0] * view.width * 0.2, way[1] * view.height * 0.2, most));
    else if (event.key === '+' || event.key === '=') look(CLOSER);
    else if (event.key === '-' || event.key === 'Escape') look(1 / CLOSER);
    else if (event.key === 'Enter' || event.key === ' ') {
      if (!event.repeat && target) enter(toWindow({ x: target.x, y: target.y - size / 2 }, goal.current, view));
    } else return;
    event.preventDefault();
  };
  const enter = (at: Point) => {
    const isInMiddle = Math.hypot(at.x - middle.x, at.y - middle.y) < Math.min(view.width, view.height) * 0.3;
    if (isInMiddle && goal.current.zoom >= near * 0.98) take();
    else if (goal.current.zoom < near * 0.98) look(CLOSER, isInMiddle ? at : middle);
    else look(1 / goal.current.zoom);
  };
  useArrows(root, !env.paused);
  useEnding(isDone, isHeard, env, api);

  const isNear = zoom >= near * 0.98;
  const isTooNear = (found > 0 || isInviting) && !isDone && zoom > 1.6 && isAway;
  const hand = <Invite gesture="tap" size={74} style={{ left: '55%', top: '50%' }} />;
  return (
    <div className="ptr-zoom" ref={root} style={{ '--speed': env.speed } as CSSProperties}>
      <div className="ptr-frame">
        <div
          className="ptr-pane"
          ref={pane}
          tabIndex={0}
          role="application"
          aria-label={t(S.view)}
          data-choice
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onKeyDown={onKey}
        >
          <div className="ptr-land" ref={land} style={{ width: WORLD.width, height: WORLD.height }} aria-hidden dangerouslySetInnerHTML={{ __html: scene.svg }} />
          <div className="ptr-land" ref={things} style={{ width: WORLD.width, height: WORLD.height, '--z1-detail': Math.ceil(scaleOf(view, most) || 1) } as CSSProperties}>
            {round.others.map((id, i) => {
              const { x, y } = places[round.ids.length + i];
              return (
                <span key={id} className="ptr-tiny" data-shaking={shaking === i || undefined} onAnimationEnd={() => setShaking(null)} style={{ left: x - size / 2, top: y - size, width: size, height: size }}>
                  <Picture resource={env.resource(id)} still alt="" />
                </span>
              );
            })}
            {target && (
              <span key={found} className="ptr-tiny" data-target style={{ left: target.x - size / 2, top: target.y - size, width: size, height: size }}>
                <Picture resource={env.resource(round.ids[found])} still alt="" />
                {(zoom >= sparkles * 0.98 || isInviting) && <Drawing className="ptr-spark" svg={SPARK} />}
                {isInviting && isNear && (
                  <span className="ptr-here">
                    <Invite gesture="tap" size={96} />
                  </span>
                )}
              </span>
            )}
          </div>
          <span className="ptr-ripple" ref={ripple} />
          {showsWay && target && (
            <span className="ptr-compass" ref={compass}>
              <svg viewBox="0 0 48 48" aria-hidden>
                <path d="M14 10 L38 24 L14 38 Z" />
              </svg>
            </span>
          )}
          <i className="ptr-aim" />
        </div>
      </div>
      <div className="ptr-panel">
        <span className="ptr-knob" data-glow={(!isNear && isInviting && !isTooNear) || undefined}>
          <RoundButton icon="plus" label={t(S.closer)} color="leaf" size="lg" sound={null} disabled={zoom >= most * 0.99} onClick={() => look(CLOSER)} />
          {!isNear && isInviting && !isTooNear && hand}
        </span>
        <div className="ptr-wanted" role="img" aria-label={isFull ? undefined : t(S.find, { name: t(wanted?.name) })}>
          <span key={shown} ref={glass} data-found={isFull || undefined}>
            <Picture resource={wanted} alt="" />
          </span>
          <ol aria-hidden>
            {round.ids.map((_, i) => (
              <li key={i} data-on={i < shown || undefined} />
            ))}
          </ol>
        </div>
        <span className="ptr-knob" data-glow={isTooNear || undefined}>
          <RoundButton icon="minus" label={t(S.away)} color="orange" size="lg" sound={null} disabled={zoom <= 1.01} onClick={() => look(1 / CLOSER)} />
          {isTooNear && isInviting && hand}
        </span>
      </div>
      {fetched && (
        <Fetched
          key={fetched.index}
          resource={env.resource(round.ids[fetched.index])}
          from={fetched.from}
          to={glass}
          speed={env.speed}
          onThere={() => {
            api.sfx('collect');
            setFetched(null);
          }}
        />
      )}
    </div>
  );
}
