import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Drawing } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { useLater, useShownSteps, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { clamp } from '../kit/pictures.ts';
import { changeAt, pictureOf, placesOf, type Change } from './changes.ts';
import { PEARL, RING } from './drawings.ts';
import { Glass, type GlassHandle } from './Glass.tsx';
import { hop } from './hop.ts';
import { goToNeighbour } from './keys.ts';
import { circleOf, FINGER, Landscape, Quarter, squareOf } from './Landscape.tsx';
import { planAlbum } from './layout.ts';
import type { DifferencesConfig, TwoRound } from './logic.ts';
import { settle, useAllThere, useLooks } from './looks.ts';
import { unitOf } from './scene.ts';
import { S } from './strings.ts';
import { useJoy, useStill } from './useRound.ts';

const SIDES = [0, 1] as const;
/** So many blind taps within this time make the glass dizzy, for a moment. */
const BLIND = { taps: 4, within: 2400, pause: 1100 };
/** A finger has gone. For so long the glasses stay to shake their heads, then the pictures are free again. */
const LINGER = 1300;
/** Pixels. Further than this, a finger looks around with the glass and no longer taps. */
const SLIP = 24;
/** Milliseconds from one ring of the solution to the next. */
const STEP = 700;
/** After so many misses in a row, one difference counts as found with some trouble. */
const TROUBLE = 5;

export function Compare({ round, env, api }: StageProps<DifferencesConfig, TwoRound>) {
  const { things, placeId } = round;
  const { t, n } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  const { picture, isTall, rim, spine } = planAlbum(size);
  const { width, height } = picture;
  const unit = unitOf(width, height);

  /* ---------- What is different ---------- */

  const looks = useLooks(round.changes.filter(({ plain }) => plain).map(({ at }) => env.resource(things[at].id)));
  const changes = useMemo<Change[] | null>(() => (looks ? settle(round.changes, (at) => looks(env.resource(things[at].id))) : null), [looks, round, things, env]);
  const pictures = SIDES.map((side) => (changes ? pictureOf(things, changes, side) : []));
  const isThere = useAllThere(stage, changes !== null && width > 1);
  /** Numbers of the changes, in the order in which they were found. */
  const [mine, setMine] = useState<readonly number[]>([]);
  const count = round.changes.length;
  const isOver = mine.length === count;
  const missing = round.changes.flatMap((_, index) => (mine.includes(index) ? [] : index));
  const steps = useShownSteps(missing.length, STEP, { ...env, held: env.held || !isThere });
  /** With what the solution has shown by now. */
  const found = [...mine, ...missing.slice(0, steps)];
  const isActive = !env.paused && !env.reveal && !isOver && isThere;

  /* ---------- Hints ---------- */

  /** The difference that somebody asked for, and how often. */
  const [help, setHelp] = useState<{ asked: number; at: number; level: 1 | 2 } | null>(null);
  if (env.hint > (help?.asked ?? 0)) {
    const isOpen = help !== null && !found.includes(help.at);
    const at = isOpen ? help.at : (missing[0] ?? -1);
    // The address of a demo can begin with the second hint.
    if (at >= 0) setHelp({ asked: env.hint, at, level: isOpen || env.hint > (help?.asked ?? 0) + 1 ? 2 : 1 });
  }
  const helped = help && !found.includes(help.at) && changes && !isOver && !env.reveal ? { places: placesOf(things, changes[help.at]), level: help.level } : null;

  /* ---------- The glass ---------- */

  const windows = useRef<(HTMLDivElement | null)[]>([]);
  const glasses = useRef<(GlassHandle | null)[]>([]);
  const [isTouched, setTouched] = useState(false);
  const [isDizzy, setDizzy] = useState(false);
  const isTold = useRef(false);
  const misses = useRef<{ times: number[]; row: number }>({ times: [], row: 0 });
  const { later } = useLater(env.held);
  const stay = useRef(() => {});
  /** Where a finger or a mouse came down, and on which picture. */
  const downs = useRef(new Map<number, { x: number; y: number; side: number }>());

  /** Both glasses look at the same place, so that the eye can compare. */
  const aim = useCallback((x: number, y: number) => {
    stay.current();
    glasses.current.forEach((glass) => (glass?.moveTo(x, y), glass?.show(true)));
  }, []);
  const putAway = () => glasses.current.forEach((glass) => glass?.show(false));
  const pointOf = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: ((event.clientX - box.left) / box.width) * width, y: ((event.clientY - box.top) / box.height) * height };
  };
  const isInside = ({ x, y }: { x: number; y: number }) => x >= 0 && y >= 0 && x <= width && y <= height;

  const find = (index: number, side: 0 | 1) => {
    if (found.includes(index)) return hop(stage.current, changes![index].at, env);
    const { at, edit } = changes![index];
    const resource = env.resource(things[at].id);
    misses.current = { times: [], row: 0 };
    api.attempt({ question: `${index}`, correct: true, resourceId: resource?.id });
    api.announce(`${t(edit.kind === 'gone' ? S.gone : S.found, { name: t(resource?.name) })} ${t(S.progress, { n: n(found.length + 1), count: n(count) })}`);
    api.sparkle(windows.current[side]!.querySelector(`[data-spot="${index}"]`));
    hop(stage.current, at, env);
    setMine([...mine, index]);
    last.current = resource;
    // The last name belongs to the end of the round.
    if (mine.length + 1 < count && resource) void api.sayResource(resource);
  };
  const last = useRef<Resource>(undefined);
  useJoy(isOver, async () => last.current && (await api.sayResource(last.current)), stage, things, env, api);
  useStill(stage, env.held);
  const showOne = useEffectEvent(() => {
    api.note(67 + 2 * steps, { instrument: 'marimba' });
    hop(stage.current, round.changes[missing[steps - 1]].at, env);
  });
  useEffect(() => {
    if (steps > 0) showOne();
  }, [steps]);

  /** Nothing is different here. That is no mistake, but tapping everywhere does not help either. */
  const miss = (time: number) => {
    const { times, row } = misses.current;
    const recent = [...times.filter((one) => time - one < BLIND.within), time];
    misses.current = { times: recent, row: row + 1 };
    api.sfx('bump');
    if (!env.reducedMotion) glasses.current.forEach((glass) => glass?.shake(env.speed));
    api.announce(t(S.same));
    // Said once. After that the bump is enough.
    if (!isTold.current) void api.say(S.same);
    isTold.current = true;
    if (row + 1 === TROUBLE) api.attempt({ question: `${missing[0]}`, correct: false });
    if (recent.length < BLIND.taps) return;
    misses.current.times = [];
    setDizzy(true);
    later(() => setDizzy(false), BLIND.pause / env.speed);
  };

  const look = (point: { x: number; y: number }, side: 0 | 1, time: number, isTap = true) => {
    if (!isActive || isDizzy || !changes) return;
    const scale = { x: width, y: height, unit };
    const open = changeAt(things, changes, point, scale, FINGER / 2);
    if (open >= 0) return find(open, side);
    // Whoever only looked around with the glass and lifts the finger has not claimed anything.
    if (!isTap) return;
    // The same thing hops in both pictures: look, no difference.
    const front = pictures[side].findLast((thing) => {
      const { left, top, side: edge } = squareOf(thing, width, height);
      return point.x >= left && point.x <= left + edge && point.y >= top && point.y <= top + edge;
    });
    if (front) hop(stage.current, front.at, env);
    miss(time);
  };

  /* ---------- Keys and screen readers ---------- */

  /** Everything that stands somewhere, in one of the pictures or in both. */
  const spots = useMemo(() => {
    if (!changes) return [];
    const nameOf = (id: string) => t(env.resource(id)?.name);
    return things.flatMap((thing, at) => {
      const index = changes.findIndex((change) => change.at === at);
      const name = nameOf(thing.id);
      if (index < 0) return [{ key: `${at}`, thing, name, other: name }];
      const { edit, side } = changes[index];
      const changed = {
        gone: () => t(S.empty), other: () => nameOf(edit.kind === 'other' ? edit.id : ''), turn: () => t(S.turned, { name }),
        size: () => t(S.smaller, { name }), move: () => t(S.moved, { name }), color: () => t(S.colored, { name }),
      }[edit.kind]();
      return [{ key: `${at}`, thing, name: side === 0 ? changed : name, other: side === 0 ? name : changed }];
    });
  }, [changes, things, env, t]);

  const lens = Math.round(clamp(unit * 0.78, 44, 116));
  return (
    <div ref={stage} className="df-stage" data-loading={!isThere || undefined} dir="ltr" style={{ '--z1-speed': env.speed } as CSSProperties} onKeyDown={goToNeighbour}>
      {width > 1 && (
        <div className="df-album" data-tall={isTall || undefined} style={{ padding: rim, '--rim': `${rim}px` } as CSSProperties}>
          {SIDES.map((side) => (
            <div
              key={side}
              ref={(element) => void (windows.current[side] = element)}
              className="df-window"
              role="group"
              aria-label={t(side === 0 ? S.first : S.second)}
              data-side={side}
              data-active={(isActive && !isDizzy) || undefined}
              style={{ width, height, order: side * 2 }}
              onPointerDown={(event) => {
                if (event.button !== 0 || !isActive) return;
                const point = pointOf(event);
                downs.current.set(event.pointerId, { ...point, side });
                setTouched(true);
                aim(point.x, point.y);
              }}
              onPointerMove={(event) => {
                if (!isActive) return;
                const point = pointOf(event);
                if (!isTouched) setTouched(true);
                aim(clamp(point.x, 0, width), clamp(point.y, 0, height));
              }}
              onPointerUp={(event) => {
                const point = pointOf(event);
                const down = downs.current.get(event.pointerId);
                downs.current.delete(event.pointerId);
                const isTap = down?.side === side && Math.hypot(point.x - down.x, point.y - down.y) < SLIP;
                if (event.button === 0 && isInside(point)) look(point, side, event.timeStamp, isTap);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === 'mouse') return putAway();
                stay.current();
                stay.current = later(putAway, LINGER / env.speed);
              }}
            >
              <Landscape place={env.resource(placeId ?? '')} things={pictures[side]} resource={env.resource} width={width} height={height}>
                {helped?.level === 1 && <Quarter thing={helped.places[0]} />}
                {helped?.level === 2 && helped.places.map((place, i) => <span key={i} className="df-halo" style={circleOf(place, width, height, 1.25)} />)}
                {changes?.flatMap((change, index) =>
                  placesOf(things, change).map((place, i) => {
                    // Something that has moved gets its ring where it stands in this picture.
                    if (change.edit.kind === 'move' && (i === 1) !== (change.side === side)) return null;
                    return (
                      <span key={`${index}-${i}`} className="df-spot" data-spot={index} data-found={found.includes(index) || undefined} style={circleOf(place, width, height, 1.16)}>
                        {found.includes(index) && <Drawing svg={RING} className="df-ring" />}
                      </span>
                    );
                  }),
                )}
                {side === 0 &&
                  spots.map(({ key, thing, name, other }, i) => {
                    const { left, top, side: edge } = squareOf(thing, width, height);
                    const middle = { x: left + edge / 2, y: top + edge / 2 };
                    return (
                      <button
                        key={key}
                        type="button"
                        className="df-key"
                        aria-label={t(S.versus, { n: n(i + 1), name, other })}
                        style={{ left, top, width: edge, height: edge }}
                        onFocus={(event) => {
                          if (!event.currentTarget.matches(':focus-visible')) return;
                          setTouched(true);
                          aim(middle.x, middle.y);
                        }}
                        onClick={(event) => look(middle, side, event.timeStamp)}
                      />
                    );
                  })}
                <Glass ref={(handle) => void (glasses.current[side] = handle)} lens={lens} isInviting={!isTouched && !helped && !env.reveal && !env.reducedMotion && isThere} isDizzy={isDizzy} />
              </Landscape>
            </div>
          ))}
          <div className="df-spine" role="img" aria-label={t(S.progress, { n: n(found.length), count: n(count) })} style={isTall ? { height: spine } : { width: spine }}>
            {round.changes.map((_, i) => (
              <span key={i} className="df-hole">
                {i < found.length && <Drawing svg={PEARL} />}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
