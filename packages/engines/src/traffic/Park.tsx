// The car park with everything that happens on it.
import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Drawing } from '@zero1/art';
import { Caption, useEnding, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { dress, HAPPY_HORN, HORNS } from './fleet.ts';
import { reportsFor } from './grade.ts';
import { groundPicture } from './ground.ts';
import { GATE, isOut, neighbourOf, rangeOf, TAXI, type Jam } from './jam.ts';
import type { Table } from './layout.ts';
import type { Around } from './logic.ts';
import { Arrow, Ghost, spotsOf } from './Marks.tsx';
import { NAMES, S } from './strings.ts';
import { Tools } from './Tools.tsx';
import { useHorn } from './useHorn.ts';
import { useJam } from './useJam.ts';
import { Vehicle } from './Vehicle.tsx';

/** Milliseconds: the taxi stops at the gate, honks and drives off, and there is time to wave. */
const AT_GATE = 420;
const LEAVING = 1500;
/** The taxi tries once whether it can go, so everybody sees what it wants. */
const TRYING = 900;

interface ParkProps {
  jam: Jam;
  /** Moves of the shortest way. */
  best: number;
  seed: number;
  count: boolean;
  around: Around;
  isFirst: boolean;
  table: Table;
  env: StageEnv;
  api: StageApi;
}

export function Park({ jam, best, seed, count, around, isFirst, table, env, api }: ParkProps) {
  const { t, n, listOf } = useLocale();
  const { unit, plate, park } = table;
  const game = useJam(jam, env, isFirst);
  const { places, isSolved, help } = game;
  const looks = useMemo(() => dress(jam, seed), [jam, seed]);
  const gate = jam.vehicles[TAXI].lane;
  const ground = useMemo(() => groundPicture(table, gate, around), [table, gate, around]);
  const honk = useHorn(api, env.paused);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const sign = useRef<HTMLSpanElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  /** How far the last vehicle went, for its speed. */
  const [stride, setStride] = useState(1);
  /** A second tap brings a vehicle back to where it was before the first one. */
  const tapped = useRef<{ vehicle: number; home: number; direction: 1 | -1 } | null>(null);
  const [phase, setPhase] = useState<'here' | 'away' | 'gone'>('here');

  const canPlay = !env.paused && !env.reveal && !isSolved;
  const atGate = isOut(places);
  const ranges = useMemo(() => jam.vehicles.map((_, i) => rangeOf(jam, places, i)), [jam, places]);
  const isOpen = ranges[TAXI].to === GATE;
  useEnding(isSolved, phase === 'gone', env, api);

  const nameOf = (i: number) => t(NAMES[looks[i].model]);
  const placeOf = (i: number, place: number) => {
    const { isAcross, lane } = jam.vehicles[i];
    return t(S.place, { name: nameOf(i), row: n((isAcross ? lane : place) + 1), col: n((isAcross ? place : lane) + 1) });
  };
  const labelOf = (i: number) => {
    const { from, to } = ranges[i];
    const { isAcross } = jam.vehicles[i];
    const ways = [from < places[i] && (isAcross ? S.left : S.up), to > places[i] && (isAcross ? S.right : S.down)].filter((way) => way !== false);
    const place = placeOf(i, places[i]);
    return ways.length > 0 ? t(S.free, { place, ways: listOf(ways.map((way) => t(way))) }) : t(S.stuck, { place });
  };

  /** Leans in a direction and comes back. */
  const lean = (i: number | null, x: number, y: number, ms = 260) => {
    if (env.reducedMotion || i === null) return;
    const body = buttons.current[i]?.firstElementChild;
    body?.animate([{ transform: 'none' }, { transform: `translate(${x * unit}px, ${y * unit}px)` }, { transform: 'none' }], { duration: ms / env.speed, easing: 'ease-out' });
  };
  const shake = (i: number) => {
    if (env.reducedMotion) return;
    const { isAcross } = jam.vehicles[i];
    const frames = [0, -5, 5, -3, 2, 0].map((share) => ({ transform: isAcross ? `translateY(${share}%)` : `translateX(${share}%)` }));
    buttons.current[i]?.firstElementChild?.animate(frames, { duration: 340 / env.speed });
  };
  /** It touches what stands in its way, and that one is startled. */
  const bump = (i: number, direction: 1 | -1) => {
    const { isAcross } = jam.vehicles[i];
    api.sfx('bump');
    lean(i, isAcross ? direction * 0.07 : 0, isAcross ? 0 : direction * 0.07);
    lean(neighbourOf(jam, places, i, direction), isAcross ? direction * 0.05 : 0, isAcross ? 0 : direction * 0.05, 320);
  };

  const drive = (vehicle: number, to: number, isTap = false) => {
    if (!canPlay || to === places[vehicle]) return;
    if (!isTap) tapped.current = null;
    setStride(Math.abs(to - places[vehicle]));
    const wasOpen = isOpen;
    const next = game.play({ vehicle, to });
    if (isOut(next.places)) {
      // The taxi is out, whatever a teacher allows: with how many moves is another question.
      api.markSolved();
      for (const report of reportsFor(next.way.length, best)) api.attempt(report);
      api.announce(t(S.out));
      return;
    }
    const opens = !wasOpen && rangeOf(jam, next.places, TAXI).to === GATE;
    api.sfx(opens ? 'open' : isTap ? 'whoosh' : 'drop');
    api.announce(opens ? `${placeOf(vehicle, to)}. ${t(S.open)}` : placeOf(vehicle, to));
  };
  const tap = (i: number) => {
    const { from, to } = ranges[i];
    const place = places[i];
    if (from === to) {
      api.sfx('bump');
      shake(i);
      return honk(HORNS[looks[i].model]);
    }
    honk(HORNS[looks[i].model]);
    const last = tapped.current?.vehicle === i ? tapped.current : null;
    if (last && place !== last.home && last.home >= from && last.home <= to) return drive(i, last.home, true);
    // Forwards first, as its nose points. The next time the other way.
    const nose = looks[i].heading === 'right' || looks[i].heading === 'down' ? 1 : -1;
    const wish = last ? (-last.direction as 1 | -1) : nose;
    const goal = wish > 0 ? to : from;
    const direction = goal === place ? (-wish as 1 | -1) : wish;
    tapped.current = { vehicle: i, home: place, direction };
    drive(i, direction > 0 ? to : from, true);
  };

  // The taxi would like to go, but somebody stands in its way.
  const hasTried = useRef(false);
  const tryToLeave = useEffectEvent(() => {
    if (hasTried.current || game.hasMoved || selected !== null || env.reveal) return;
    hasTried.current = true;
    const far = ranges[TAXI].to - places[TAXI] + 0.05;
    const body = buttons.current[TAXI]?.firstElementChild;
    const going = { duration: (900 + far * 160) / env.speed, easing: 'ease-in-out' };
    body?.animate([{ transform: 'none' }, { transform: `translateX(${far * unit}px)`, offset: 0.45 }, { transform: `translateX(${(far - 0.09) * unit}px)`, offset: 0.55 }, { transform: `translateX(${far * unit}px)`, offset: 0.65 }, { transform: 'none' }], going);
    const blocker = neighbourOf(jam, places, TAXI, 1);
    const other = blocker === null ? null : buttons.current[blocker]?.firstElementChild;
    other?.animate([{ transform: 'none' }, { transform: `translateX(${unit * 0.05}px)` }, { transform: 'none' }], { duration: 300 / env.speed, delay: (going.duration as number) * 0.42 });
  });
  useEffect(() => {
    if (env.paused || env.reducedMotion) return;
    const timer = setTimeout(() => tryToLeave(), TRYING);
    return () => clearTimeout(timer);
  }, [env.paused, env.reducedMotion]);

  // At the gate: a happy honk, and away. A shown solution has to be over in time, also for those who play slowly.
  const pace = env.reveal ? Math.max(1, env.speed) : env.speed;
  const leave = useEffectEvent(() => {
    setPhase('away');
    honk(HAPPY_HORN);
    if (game.moves <= best && count && !env.reveal) api.sparkle(sign.current);
  });
  // A shown solution always counts as paused, and it goes on.
  const isHeld = env.paused && !env.reveal;
  useEffect(() => {
    if (!atGate || isHeld || phase === 'gone') return;
    const timer = phase === 'here' ? setTimeout(() => leave(), AT_GATE / pace) : setTimeout(() => setPhase('gone'), LEAVING / pace);
    return () => clearTimeout(timer);
  }, [atGate, isHeld, phase, pace]);

  const tellHelp = useEffectEvent(() => {
    if (help && env.hint > 0) api.announce(t(S.helpMove, { name: labelOf(help.move.vehicle) }));
  });
  useEffect(() => tellHelp(), [env.hint]);

  const helped = help?.move.vehicle ?? null;
  const shown = helped !== null && help!.isExact ? helped : canPlay ? selected : null;
  const exact = help?.isExact ? help.move : null;
  const spots = shown === null ? [] : spotsOf(jam.vehicles[shown], places[shown], exact ? { from: Math.min(exact.to, places[shown]), to: Math.max(exact.to, places[shown]) } : ranges[shown]);
  const isBest = phase !== 'here' && game.moves <= best;
  // Off the toy. In calm mode it does not drive, so it waits on the road where everybody sees it, if there is one.
  const road = plate.width / unit - park.x;
  const gone = env.reducedMotion && road > 8.12 ? Math.min(road - 2.07, 6.5) : road + 0.4;

  return (
    <div className="tf-plate" data-around={around} data-calm={env.reducedMotion || undefined} style={{ left: plate.x, top: plate.y, width: plate.width, height: plate.height, '--u': `${unit}px`, '--x0': `${park.x * unit}px`, '--y0': `${park.y * unit}px`, '--gate': gate } as CSSProperties}>
      <div className="tf-ground">
        <Drawing svg={ground} />
        <div className="tf-park" role="group" aria-label={t(S.board)}>
          {shown !== null && spots.map((spot, i) => (
            <Arrow key={spot.cell} vehicle={jam.vehicles[shown]} spot={spot} index={i} gate={gate} isCalling={exact !== null} onPress={() => { setSelected(shown); drive(shown, spot.to); }} />
          ))}
          {exact && env.hint > 0 && <Ghost vehicle={jam.vehicles[exact.vehicle]} look={looks[exact.vehicle]} to={exact.to} />}
          {jam.vehicles.map((vehicle, i) => (
            <Vehicle
              key={i}
              ref={(button) => { buttons.current[i] = button; }}
              vehicle={vehicle}
              look={looks[i]}
              place={i === TAXI && phase !== 'here' ? gone : places[i]}
              range={ranges[i]}
              isFree={i === TAXI && isOpen}
              label={labelOf(i)}
              pace={i === TAXI && phase !== 'here' ? 1100 / pace : (game.pace ?? (130 + 55 * stride) / env.speed)}
              canPlay={canPlay}
              marks={{ help: helped === i, ready: i === TAXI && isOpen && canPlay, away: i === TAXI && phase !== 'here', cheer: i !== TAXI && phase !== 'here' ? i % 5 : undefined, quiet: env.reducedMotion }}
              onSelect={() => setSelected(i)}
              onTap={() => tap(i)}
              onMove={(to) => drive(i, to)}
              onStuck={(direction) => bump(i, direction)}
              onTurn={() => { api.sfx('bump'); shake(i); }}
            />
          ))}
          <span className="tf-boom" data-open={isOpen || undefined} />
        </div>
      </div>
      <Tools
        table={table}
        count={count ? { moves: game.moves, best, isBest } : null}
        canUndo={canPlay && game.hasMoved}
        canRestart={canPlay && game.moves > 0}
        signRef={sign}
        onUndo={() => { if (canPlay) { tapped.current = null; setStride(2); game.back(); } }}
        onRestart={() => { if (canPlay) { tapped.current = null; setStride(3); game.restart(); } }}
      />
      {isBest && count && !env.reveal && <div dir="auto" className="tf-praise"><Caption>{t(S.shortest)}</Caption></div>}
    </div>
  );
}
