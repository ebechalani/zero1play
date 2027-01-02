import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { forLevel } from '@zero1/core';
import { useGameLoop, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale, useT } from '@zero1/i18n';
import { Ball, drawDots, rollBy, UPRIGHT, type Mood } from './Ball.tsx';
import { BALL, distance, placesOf, readBoard, type Point } from './board.ts';
import { NUMBER_BOARDS, ROLL_BOARDS } from './boards.ts';
import { Flag, Tablet } from './drawings.tsx';
import { ballSize, Floor, Walls, type WallPaint } from './Floor.tsx';
import { FRAME, planBoard, seen, seenWay, wayOnBoard, type View } from './layout.ts';
import type { BalanceConfig, BalanceRound } from './logic.ts';
import { Row } from './Row.tsx';
import { Stick } from './Stick.tsx';
import { S } from './strings.ts';
import { at, Gate, Things } from './Things.tsx';
import { useNews } from './useNews.ts';
import { TRAVEL, useSteering } from './useSteering.ts';
import { useTilt } from './useTilt.ts';
import { advance, bridgeOn, newWorld, PACES, TIMES, wayOn, type Play, type World } from './world.ts';
import './balance.css';

const PAINTS: WallPaint[] = ['leaf', 'turquoise', 'purple'];
/** Degrees that the board leans, and in calm mode, where a tilting picture can make somebody dizzy. */
const LEAN = 11;
const CALM_LEAN = 4;
/** Footprints go this many places ahead. */
const AHEAD = 5;
/** How many numbers of the row can be read at the beginning: all of them, then only what tells how to count. */
const SHOWN = { 1: 10, 2: 1, 3: 2 };

/** Bigger than it should be, and back again: something soft that pops up. */
const pop = (share: number) => 1 + 2.7 * (share - 1) ** 3 + 1.7 * (share - 1) ** 2;
/** Two jumps for joy in the dish, the second one smaller. From 0 to 1 and back, twice. */
const jump = (share: number) => Math.abs(Math.sin(Math.PI * 2 * share)) * (share < 0.5 ? 1 : 0.55);

export function Stage({ config, round, roundIndex, env, api }: StageProps<BalanceConfig, BalanceRound>) {
  const t = useT();
  const { dir, spoken } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const board = useMemo(() => readBoard((round.row.length > 0 ? NUMBER_BOARDS : ROLL_BOARDS)[round.board]!), [round]);
  const play = useMemo<Play>(
    () => ({ board, spots: round.spots, still: env.reducedMotion, pace: PACES[forLevel(config.levels, env.difficulty).pace] }),
    [board, round, config, env.reducedMotion, env.difficulty],
  );
  const tilt = useTilt(config.tilt, roundIndex === 0);
  const plan = planBoard({ width, height, cols: board.cols, rows: board.rows, beads: round.row.length, hasButton: tilt.state !== 'none', scale: env.scale });
  const { cell, isBeside, turned } = plan;
  const view = useMemo<View>(() => ({ cols: board.cols, rows: board.rows, mirrored: round.mirrored, turned }), [board, round, turned]);

  const world = useRef<World>(null);
  world.current ??= newWorld(play);
  /** What React shows of the world. It changes a few times in a round, and the ball 120 times a second. */
  const [shown, setShown] = useState({ found: 0, flag: null as number | null, isOpen: false, mood: 'happy' as Mood, isOver: false });
  const [way, setWay] = useState<Point[]>([]);

  const seat = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const ball = useRef<HTMLDivElement>(null);
  const ballShadow = useRef<HTMLDivElement>(null);
  const dots = useRef<SVGGElement>(null);
  const face = useRef<SVGGElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  const bridges = useRef<HTMLDivElement>(null);
  const numbers = useRef<HTMLDivElement>(null);
  const goal = useRef<HTMLElement>(null);
  const pose = useRef({ dots: UPRIGHT, at: null as Point | null });

  const isActive = !env.paused && !env.reveal && !shown.isOver;
  const steering = useSteering({
    view,
    isActive,
    readTilt: tilt.read,
    world: () => world.current!,
    // Whoever cannot drag leads the ball with taps alone.
    tapLasts: env.tapMode ? 5 : 1.6,
    onTouchBall: () => tickle(),
    placeAt(x, y) {
      const { left, top } = seat.current!.getBoundingClientRect();
      return { x: (x - left) / cell - FRAME, y: (y - top) / cell - FRAME };
    },
  });
  const { tell, tickle } = useNews({ round, env, api, numbers, goal, tray, ball, setShown });

  const step = () => {
    const want = steering.read(world.current!);
    world.current = advance(world.current!, play, want && wayOnBoard(view, want));
    for (const news of world.current.news) tell(news, world.current);
    if (isOwed.current && world.current.phase === 'roll') showWay();
  };

  const draw = () => {
    const now = world.current!;
    const place = seen(view, now.ball);
    const lean = seenWay(view, now.lean);
    const angle = env.reducedMotion ? CALM_LEAN : LEAN;
    tray.current!.style.transform = `rotateX(${(-lean.y * angle).toFixed(2)}deg) rotateY(${(lean.x * angle).toFixed(2)}deg)`;
    shadow.current!.style.transform = `translate(${(-lean.x * 0.12 * cell).toFixed(1)}px, ${((0.3 - lean.y * 0.12) * cell).toFixed(1)}px)`;
    knob.current!.style.transform = `translate(${(lean.x * TRAVEL * plan.stick).toFixed(1)}px, ${(lean.y * TRAVEL * plan.stick).toFixed(1)}px)`;

    // Falling makes it small, and at the flag it pops up again.
    const sunk = Math.min(1, now.since / TIMES.sink);
    const risen = Math.min(1, now.since / (TIMES.rise * 0.6));
    const size = env.reducedMotion ? 1 : now.phase === 'sink' ? 1 - 0.72 * sunk ** 1.6 : now.phase === 'rise' ? pop(risen) : 1;
    const { x, y } = { x: place.x * cell, y: place.y * cell };
    const high = now.phase === 'cup' && !env.reducedMotion ? jump(now.since / TIMES.cup) : 0;
    ball.current!.style.transform = `translate(${x.toFixed(1)}px, ${(y - high * 0.42 * cell).toFixed(1)}px) scale(${(size * (1 + 0.14 * high)).toFixed(3)})`;
    ball.current!.style.opacity = now.phase === 'sink' ? `${1 - Math.max(0, sunk - 0.55) / 0.45}` : now.phase === 'rise' ? `${Math.min(1, risen * 3)}` : '1';
    ballShadow.current!.style.transform = `translate(${(x + (0.07 - lean.x * 0.07) * cell).toFixed(1)}px, ${(y + (0.11 - lean.y * 0.05) * cell).toFixed(1)}px) scale(${(size * (1 - 0.25 * high)).toFixed(3)})`;
    ballShadow.current!.style.opacity = now.phase === 'sink' ? '0' : '1';

    const before = pose.current.at ?? place;
    const isRolling = now.phase === 'roll' || now.phase === 'cup';
    if (isRolling) pose.current.dots = rollBy(pose.current.dots, { x: (place.x - before.x) / BALL, y: (place.y - before.y) / BALL });
    pose.current.at = place;
    drawDots(dots.current!, pose.current.dots);
    const speed = seenWay(view, now.speed);
    face.current!.setAttribute('transform', `translate(${(Math.max(-3, Math.min(3, speed.x)) * 3.4).toFixed(1)} ${(Math.max(-3, Math.min(3, speed.y)) * 3).toFixed(1)})`);

    board.waters.forEach((water, i) => {
      const middle = seen(view, bridgeOn(water, now.time, play.still).at);
      (bridges.current!.children[i] as HTMLElement).style.transform = `translate(${(middle.x * cell).toFixed(1)}px, ${(middle.y * cell).toFixed(1)}px)`;
    });

    // Footprints that were followed are not needed any more.
    const passed = way.findIndex((entry, i) => i > 0 && Math.hypot(entry.x - now.ball.x, entry.y - now.ball.y) < 0.4);
    if (passed > 0) setWay(passed < way.length - 1 ? way.slice(passed) : []);
  };
  useGameLoop({ runs: cell > 0 && isActive, speed: env.speed, step, draw });
  const redraw = useEffectEvent(draw);
  useLayoutEffect(() => {
    if (cell > 0) redraw();
  }, [cell, view]);

  /** A hint that was asked for while the ball lay in a hole. It comes as soon as the ball is back. */
  const isOwed = useRef(false);
  const showWay = () => {
    isOwed.current = world.current!.phase !== 'roll';
    if (isOwed.current) return;
    const next = wayOn(world.current!, play);
    // It never ends on the water: that would send the ball for a bath.
    const isWet = (place: Point | undefined) => place !== undefined && board.waters.some((water) => placesOf(water).some((wet) => distance(wet, place) < 0.1));
    setWay(next.slice(0, AHEAD + (isWet(next[AHEAD]) ? 2 : 1)));
    if (next.length < 2) return;
    const { x, y } = seenWay(view, { x: next[1]!.x - next[0]!.x, y: next[1]!.y - next[0]!.y });
    const words = Math.abs(x) > Math.abs(y) ? (x > 0 ? S.goRight : S.goLeft) : y > 0 ? S.goDown : S.goUp;
    void api.say(spoken(words));
    api.announce(t(words));
  };
  const help = useEffectEvent(showWay);
  useEffect(() => {
    if (env.hint > 0) help();
  }, [env.hint]);

  const invite = useMemo(() => {
    const [from, to] = wayOn(newWorld(play), play);
    return from && to ? seenWay(view, { x: to.x - from.x, y: to.y - from.y }) : null;
  }, [play, view]);
  const tiltButton = usePress<HTMLButtonElement>(() => {
    if (!isActive) return;
    api.sfx('tap');
    tilt.toggle();
  });

  const { cols, rows } = turned ? { cols: board.rows, rows: board.cols } : board;
  const numbersRow = round.row.length > 0 && <Row row={round.row} found={shown.found} shown={SHOWN[env.difficulty]} size={plan.bead} perLine={plan.perLine} />;
  return (
    <div
      ref={stage}
      className="bl-stage"
      data-beside={isBeside || undefined}
      data-calm={env.reducedMotion || undefined}
      style={{ '--c': `${cell}px`, '--cols': cols, '--rows': rows, '--frame': FRAME, '--z1-speed': env.speed } as CSSProperties}
    >
      {cell > 0 && (
        <>
          {!isBeside && numbersRow}
          <div className="bl-room">
            <div ref={seat} className="bl-seat" dir="ltr" role="img" aria-label={t(S.board)} {...steering.board}>
              <div ref={shadow} className="bl-shadow" />
              <div ref={tray} className="bl-tray">
                <div className="bl-frame" />
                <div className="bl-land">
                  <Floor board={board} view={view} />
                  <Things board={board} view={view} row={round.row} spots={round.spots} found={shown.found} flag={shown.flag} isOpen={shown.isOpen} bridges={bridges} numbers={numbers} way={way} />
                  <div ref={ballShadow} className="bl-ball-shadow" />
                </div>
                <div className="bl-land bl-high">
                  {board.gate && <Gate gate={board.gate} view={view} isOpen={shown.isOpen} />}
                  <Walls board={board} view={view} paint={PAINTS[Math.floor((round.board / (round.row.length > 0 ? NUMBER_BOARDS : ROLL_BOARDS).length) * 3)]!} />
                </div>
                <div className="bl-land bl-higher">
                  <i ref={goal} className="bl-flag bl-goal" data-reached={shown.isOver || undefined} data-waiting={!shown.isOpen && board.gate ? '' : undefined} style={at(view, board.goal)}>
                    <Flag big />
                  </i>
                  <div ref={ball} className="bl-ball" style={{ '--b': `${ballSize(cell)}px` } as CSSProperties}>
                    <Ball mood={shown.mood} dots={dots} face={face} />
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="bl-side" dir={dir}>
            {isBeside && numbersRow}
            <Stick size={plan.stick} invite={steering.isUsed || tilt.state === 'on' || !isActive ? null : invite} knob={knob} handlers={steering.stick} />
            {tilt.state !== 'none' && (
              <button type="button" className="z1-paint bl-tilt" data-paint={tilt.state === 'on' ? 'leaf' : 'white'} aria-pressed={tilt.state === 'on'} aria-label={t(S.tilt)} {...tiltButton}>
                <Tablet />
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
