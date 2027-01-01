import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { Expression } from '@zero1/core';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Board, type Mark } from './Board.tsx';
import { Lantern, OrderPad } from './Controls.tsx';
import type { StagePlan } from './layout.ts';
import type { MazeRound } from './logic.ts';
import { exits, headingTo, ordersTo, STEP_X, STEP_Y, stepFrom, turn, wayTo, type Heading, type Order } from './maze.ts';
import { noteOf } from './song.ts';
import { isDeadEnd } from './steer.ts';
import { HEADING_NAMES, ORDERS, S } from './strings.ts';
import { useLead } from './useLead.ts';
import { useWalker } from './useWalker.ts';
import { isGateOpen, type News, type Walk } from './walk.ts';

/** So many steps are fine: some times those of the shortest way, and a few more. Whoever explores needs them. */
const FINE = { see: [2.5, 10], turns: [2, 10], dark: [3, 12] } as const;
/** The first hint shows so many steps, the second one half of the way. */
const FIRST_HINT = 4;
/** The lantern shines for so many milliseconds. After so many steps it can do it again. */
const SHINES = 2600;
const REFILL = 8;
/** A long answer is walked quickly. More notes than one in so many milliseconds are only noise. */
const QUICKEST = 110;
/** Orders that may wait. More of them, and nobody knows any more what the friend is doing. */
const WAITING = 4;

interface PlayProps {
  round: MazeRound;
  isFirst: boolean;
  env: StageEnv;
  api: StageApi;
  plan: StagePlan;
  /** Somebody has touched the maze. */
  onPlay(): void;
}

export function Play({ round, isFirst, env, api, plan, onPlay }: PlayProps) {
  const { mode } = round;
  const maze = round.mazes[plan.index];
  const { view } = plan;
  const { t, n, listOf, spoken } = useLocale();
  const isSteered = mode === 'turns';

  const board = useRef<HTMLDivElement>(null);
  const movers = { friend: useRef<HTMLDivElement>(null), body: useRef<HTMLDivElement>(null), car: useRef<HTMLDivElement>(null), light: useRef<HTMLElement>(null), goal: useRef<HTMLDivElement>(null) };

  const [here, setHere] = useState<{ place: number; heading: Heading; taken: number[] }>({ place: maze.start, heading: maze.heading, taken: [] });
  const [marks, setMarks] = useState<Mark[]>([]);
  const [face, setFace] = useState<Expression>('idle');
  const [isWon, setWon] = useState(false);
  const [dots, setDots] = useState<number[]>([]);
  const [inviting, setInviting] = useState<'hand' | 'places' | null>(isSteered ? null : 'hand');
  // A night begins with a look at the whole maze. Who knows the game well does without it.
  const [isLit, setLit] = useState(mode === 'dark' && (isFirst || env.difficulty < 3));
  const [oil, setOil] = useState(1);
  /** The lantern was used, or this is not the first round any more. */
  const [knowsLantern, setKnowsLantern] = useState(!isFirst);
  /** Nobody has given an order yet, or somebody touched the maze instead of the buttons. */
  const [isNew, setNew] = useState(true);
  const [limit] = useState(() => {
    const [times, more] = FINE[mode];
    return times * (isSteered ? ordersTo : wayTo)(maze, { place: maze.start }).length + more;
  });
  /** Far too many steps were reported. */
  const isFar = useRef(false);
  const lastNote = useRef(0);

  const isActive = !env.paused && !env.reveal && !isWon;
  const cellName = (place: number) => {
    const { x, y } = view.at(place);
    return t(S.place, { x: n(x + 1), y: n(y + 1) });
  };
  const openWays = (place: number, walk: Pick<Walk, 'taken'>) =>
    listOf([0, 1, 2, 3].filter((shown) => stepFrom(maze, place, view.headingFrom(shown), isGateOpen(maze, walk)) !== null).map((shown) => t(HEADING_NAMES[shown])));

  /* ---------- What happens on the way ---------- */

  /** The friend leans against what is in the way, or hops on the spot. */
  const move = (heading: Heading | null) => {
    if (env.reducedMotion) return;
    const [x, y] = heading === null ? [0, -0.5] : [STEP_X[view.heading(heading)], STEP_Y[view.heading(heading)]];
    movers.body.current!.animate(
      [{ transform: 'none' }, { transform: `translate(${x * 24}%, ${y * 24}%)`, offset: 0.4, easing: 'ease-out' }, { transform: `translate(${x * -4}%, ${y * -4}%)`, offset: 0.72 }, { transform: 'none' }],
      { duration: 340 / env.speed, easing: 'ease-in' },
    );
  };
  const bump = (heading: Heading) => {
    const { place, taken } = walker.walk.current;
    const isGate = exits(maze, place).includes(heading) && stepFrom(maze, place, heading, taken.size === maze.items.length) === null;
    move(heading);
    api.sfx('bump');
    setFace('surprised');
    if (!isGate) return api.announce(t(S.bump));
    setInviting(null);
    const gate = board.current!.querySelector('.mz-gate > div');
    if (!env.reducedMotion) gate?.animate([{ translate: '0' }, { translate: '4%' }, { translate: '-4%' }, { translate: '2%' }, { translate: '0' }], { duration: 380 });
    void api.say(t(S.gateShut));
  };

  const arrive = (from: number, item: number | null, walk: Walk) => {
    const { place, taken, count } = walk;
    const heading = headingTo(maze, from, place);
    setMarks((marks) => {
      const back = marks.findIndex((mark) => (mark.from === from && mark.heading === heading) || (mark.from === place && mark.heading === turn(heading, 2)));
      return back < 0 ? [...marks, { from, heading, isTwice: false }] : marks.map((mark, i) => (i === back ? { ...mark, isTwice: true } : mark));
    });
    setDots((dots) => (dots.includes(place) ? dots.slice(dots.indexOf(place) + 1) : dots));
    setOil((oil) => Math.min(1, oil + 1 / REFILL));
    const { x, y } = view.at(place);
    // One sound at a time: what is found has its own, and the goal has the tune of the round.
    const time = performance.now();
    if (env.reveal ? time - lastNote.current > QUICKEST : item === null && place !== maze.goal) {
      lastNote.current = time;
      api.note(...noteOf(round.look, x, view.rows - 1 - y));
    }
    if (env.reveal) {
      if (place === maze.goal) setWon(true);
      return;
    }
    if (item !== null) {
      api.sparkle(board.current!.querySelector(`[data-item="${item}"]`));
      api.attempt({ question: `item-${item}`, correct: true });
      setFace('happy');
      const left = maze.items.length - taken.size;
      if (left > 0) api.announce(t(S.found, { n: n(left) }));
      else void api.say(t(S.gateOpen));
    }
    // Far too many steps are only counted where everybody sees that this was not the way.
    if (count > limit && isDeadEnd(maze, place) && item === null && !isFar.current) {
      isFar.current = true;
      api.attempt({ question: 'way', correct: false });
    }
    if (place !== maze.goal) return;
    walk.way = [];
    walk.orders = [];
    walk.finger = null;
    setWon(true);
    setFace('celebrating');
    api.sparkle(movers.goal.current);
    api.announce(t(S.arrived));
    // Quietly, because the tune of the round follows at once.
    if (!isFar.current) api.attempt({ question: 'way', correct: true, quiet: true });
    api.attempt({ question: 'goal', correct: true, quiet: true });
    api.complete();
  };

  const walker = useWalker({
    env, maze, plan, friend: movers.friend, car: movers.car, light: movers.light,
    onNews(news: News, walk) {
      if (news.type === 'turned') api.sfx('turn');
      else if (news.type === 'arrived') {
        setFace('walking');
        arrive(news.from, news.item, walk);
      } else bump(news.heading);
      setHere({ place: walk.place, heading: walk.heading, taken: [...walk.taken] });
    },
    onRest({ place, taken }) {
      if (isWon || place === maze.goal) return;
      setFace('idle');
      api.announce(t(S.ways, { place: cellName(place), ways: openWays(place, { taken }) }));
    },
  });

  // It is surprised or happy only for a moment.
  useEffect(() => {
    if (face !== 'surprised' && face !== 'happy') return;
    const timer = setTimeout(() => setFace('idle'), 1100);
    return () => clearTimeout(timer);
  }, [face]);

  /* ---------- What somebody does ---------- */

  /** From the first touch on this maze stays, and nobody has to be shown what to do. */
  const begin = () => {
    onPlay();
    setNew(false);
    setInviting(null);
  };
  const order = (order: Order, isHeld: boolean) => {
    if (!isActive) return;
    begin();
    const { orders } = walker.walk.current;
    // Whoever keeps "forward" pressed stops at the wall instead of bumping into it again and again.
    const { place, heading, taken } = walker.standing();
    if (isHeld && (orders.length > 0 || stepFrom(maze, place, heading, taken.size === maze.items.length) === null)) return;
    if (orders.length < WAITING) walker.lead(({ orders }) => orders.push(order));
  };
  const lead = useLead({
    board, plan, maze, walker, isSteered,
    isActive,
    onTouch: begin,
    onHop() {
      move(null);
      api.sfx('tap');
      setFace('happy');
      if (isSteered) setNew(true);
      else setInviting('places');
    },
    onBump: bump,
    onLost: () => setInviting('places'),
    onOrder: order,
  });

  const light = () => {
    if (!isActive) return false;
    if (isLit) return true;
    if (oil < 1) {
      api.sfx('retry');
      api.announce(t(S.lanternWaits));
      return false;
    }
    onPlay();
    api.sfx('unlock');
    setLit(true);
    setOil(0);
    setKnowsLantern(true);
    return true;
  };
  // The light waits while the game is paused.
  useEffect(() => {
    if (!isLit || env.paused) return;
    const timer = setTimeout(() => setLit(false), SHINES / env.speed);
    return () => clearTimeout(timer);
  }, [isLit, env.paused, env.speed]);

  /* ---------- Help and the answer ---------- */

  const help = useEffectEvent(() => {
    const now = walker.standing();
    const way = wayTo(maze, now);
    // Up to the next thing at most, because from there the way often comes back.
    const thing = way.findIndex((place) => maze.items.some((item, i) => item === place && !now.taken.has(i)));
    const next = way.slice(0, Math.min(env.hint > 1 ? Math.max(FIRST_HINT + 2, Math.ceil(way.length / 2)) : FIRST_HINT, thing < 0 ? Infinity : thing + 1));
    setDots(next);
    setInviting(null);
    // Whoever turns the tablet now keeps the maze with its dots.
    onPlay();
    const order = isSteered && ordersTo(maze, now)[0];
    void api.say(spoken(order ? ORDERS[order].name : S.follow));
    const names = [now.place, ...next].slice(0, FIRST_HINT + 1).flatMap((place, i, all) => (i === 0 ? [] : t(HEADING_NAMES[view.heading(headingTo(maze, all[i - 1], place))])));
    api.announce(t(S.hintWay, { ways: listOf(names) }));
  });
  useEffect(() => {
    if (env.hint > 0) help();
  }, [env.hint]);
  const show = useEffectEvent(() => {
    setDots([]);
    setInviting(null);
    onPlay();
    setFace('walking');
    walker.showWay(isSteered);
  });
  useEffect(() => {
    if (env.reveal) show();
  }, [env.reveal]);

  /** The order that leads to the next dot. In the first round it glows until somebody has pressed a button. */
  const isGuided = isSteered && isActive && (dots.length > 0 || (isNew && (isFirst || env.difficulty === 1)));
  const wanted = isGuided ? (ordersTo(maze, { ...here, taken: new Set(here.taken) })[0] ?? null) : null;

  const label = [
    t(S.maze, { cols: n(view.cols), rows: n(view.rows) }),
    t(S.friendAt, { place: cellName(here.place) }) + (isSteered ? `. ${t(S.looking, { way: t(HEADING_NAMES[view.heading(here.heading)]) })}` : ''),
    t(S.goalAt, { place: cellName(maze.goal) }),
    maze.items.length > here.taken.length && t(S.itemsAt, { places: maze.items.filter((_, i) => !here.taken.includes(i)).map(cellName).join('; ') }),
    t(isSteered ? S.keysTurn : S.keys),
  ].filter(Boolean);
  return (
    <>
      <Board
        role="application"
        tabIndex={0}
        aria-label={label.join('. ')}
        data-first={isFirst || undefined}
        round={round}
        env={env}
        maze={maze}
        plan={plan}
        movers={movers}
        board={board}
        place={here.place}
        heading={here.heading}
        face={face}
        marks={marks}
        taken={new Set(here.taken)}
        dots={dots}
        inviting={isActive ? inviting : null}
        isLit={isLit || env.reveal || isWon}
        isWon={isWon}
        {...lead}
      />
      {plan.buttons && isSteered && <OrderPad buttons={plan.buttons} wanted={wanted} onOrder={order} />}
      {plan.buttons && mode === 'dark' && <Lantern buttons={plan.buttons} isLit={isLit} oil={oil} isCalling={isActive && !isLit && oil === 1 && (env.hint > 0 || (!knowsLantern && marks.length > 1))} still={env.reducedMotion} onLight={light} />}
    </>
  );
}
