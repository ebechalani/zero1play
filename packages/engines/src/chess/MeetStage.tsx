import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { Drawing } from '@zero1/art';
import { heard, showPace, useEnding, usePress, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { EMPTY, letterOf, setCell } from './board.ts';
import { Board, boardAspect, ROCK_CELL, STAR_CELL, type Trace } from './Board.tsx';
import { PIECES } from './drawings.ts';
import type { ChessConfig, MeetRound } from './logic.ts';
import { beginningOf, guardedIn, guardsLeft, isDone, isForbidden, makeField, movesFrom, starsLeft, stepTo, watchersOf, wayFrom, type Field, type Spot } from './meet.ts';
import { placeName } from './notation.ts';
import { Pips, Puzzle } from './Puzzle.tsx';
import { Says } from './Says.tsx';
import { NAMES, S, TITLES, WAYS } from './strings.ts';

interface Now {
  spot: Spot;
  used: number;
  /** Goes up with every change, also when the piece goes back to the beginning. */
  count: number;
  trace: Trace | null;
}

/** Milliseconds: how long a guard shows where it looks, a pawn stands still that has gone past a star, and each step of the solution takes. */
const LOOK = 2400;
const LOST = 1300;
const STEP = 750;
/** So many moves more than needed are still good. */
const GOOD = 2;

function cellsOf(field: Field, spot: Spot): string {
  let cells = EMPTY.repeat(field.size * field.size);
  for (const at of field.rocks) cells = setCell(cells, at, ROCK_CELL);
  for (const at of starsLeft(field, spot)) cells = setCell(cells, at, STAR_CELL);
  for (const { at, kind } of guardsLeft(field, spot)) cells = setCell(cells, at, letterOf(kind, 1));
  return setCell(cells, spot.at, letterOf(field.piece, 0));
}

/** One piece collects stars, as chess allows it to move. */
export function MeetStage({ config, round, env, api }: StageProps<ChessConfig, MeetRound>) {
  const { t, spoken } = useLocale();
  const { field, best } = useMemo(() => makeField(round), [round]);
  const { size, piece } = field;
  const [now, setNow] = useState<Now>(() => ({ spot: beginningOf(field), used: 0, count: 0, trace: null }));
  const [isHeard, setIsHeard] = useState(false);
  /** Guards that show where they look, and whether somebody wanted to go there. */
  const [looking, setLooking] = useState<{ places: number[]; isWarning: boolean } | null>(null);
  const { spot, used, count } = now;
  const isStill = env.paused || env.reveal;
  const done = isDone(field, spot);
  const way = useMemo(() => wayFrom(field, spot), [field, spot]);

  const moveTo = (to: number) => {
    const cell = cellsOf(field, spot)[to]!;
    setNow({ spot: stepTo(field, spot, to), used: used + 1, count: count + 1, trace: { slides: [[spot.at, to]], gone: cell === EMPTY ? undefined : { at: to, cell } } });
    setLooking(null);
    return cell;
  };
  const restart = () => {
    api.sfx('whoosh');
    setLooking(null);
    setNow({ spot: beginningOf(field), used: 0, count: count + 1, trace: { slides: [[spot.at, field.start]], isBack: true } });
  };

  const play = (to: number, square: HTMLElement): boolean => {
    if (isStill || done || !movesFrom(field, spot).includes(to)) return false;
    const cell = moveTo(to);
    api.sfx(cell === STAR_CELL ? 'collect' : cell === EMPTY ? 'drop' : 'flip');
    if (cell === STAR_CELL) api.sparkle(square);
    api.announce(t(S.holds, { place: placeName(to, size, size), what: cell === STAR_CELL ? t(S.star) : t(NAMES[piece]) }));
    if (isDone(field, stepTo(field, spot, to))) {
      // Whoever collects everything has done it, whatever a teacher allows. The other two questions are about how short the way was.
      api.markSolved();
      api.attempt({ question: 'stars', correct: true });
      api.attempt({ question: 'short', correct: used + 1 <= best + GOOD, quiet: true });
      api.attempt({ question: 'shortest', correct: used + 1 <= best, quiet: true });
      void heard(null, env.speed).then(() => setIsHeard(true));
    }
    return true;
  };
  useEnding(done, isHeard, env, api);

  /* A guard shows where it looks when somebody touches it, or wants to go there. */
  const look = (at: number): boolean => {
    const guard = guardsLeft(field, spot).find((one) => one.at === at);
    if (isForbidden(field, spot, at)) {
      api.sfx('bump');
      api.mascot('surprised', 1500);
      api.announce(t(S.guarded));
      setLooking({ places: [at, ...watchersOf(field, spot, at).map((one) => one.at)], isWarning: true });
      return true;
    }
    if (!guard) return false;
    api.sfx('flip');
    setLooking({ places: guardedIn({ ...field, guards: [guard] }, -1).flatMap((is, place) => (is ? [place] : [])), isWarning: false });
    return true;
  };
  useEffect(() => {
    if (!looking) return;
    const timer = setTimeout(() => setLooking(null), LOOK / env.speed);
    return () => clearTimeout(timer);
  }, [looking, env.speed]);

  /* A pawn that has gone past a star cannot turn around, so it begins again. */
  const isLost = !done && way === null;
  const goBack = useEffectEvent(restart);
  useEffect(() => {
    if (!isLost || isStill) return;
    const timer = setTimeout(goBack, LOST / env.speed);
    return () => clearTimeout(timer);
  }, [isLost, isStill, env.speed]);

  /* The solution, step by step. */
  const showStep = useEffectEvent(() => {
    if (way === null) return restart();
    if (way.length > 0) api.sfx(moveTo(way[0]!) === STAR_CELL ? 'collect' : 'drop');
  });
  const pace = useRef(0);
  useEffect(() => {
    if (!env.reveal || done) return;
    // Whoever is stuck goes back to the start first.
    pace.current ||= showPace(way?.length ?? best + 1, STEP / env.speed);
    const timer = setTimeout(showStep, pace.current);
    return () => clearTimeout(timer);
  }, [env.reveal, env.speed, done, count]);

  /* The friend says once how the piece goes. */
  const isIntroduced = useRef(false);
  const introduce = useEffectEvent(() => void api.say(spoken(WAYS[piece])));
  useEffect(() => {
    if (isStill || isIntroduced.current) return;
    isIntroduced.current = true;
    introduce();
  }, [isStill]);
  const listen = usePress<HTMLButtonElement>(() => !isStill && introduce());

  const next = !done && way ? way.find((to) => field.stars.includes(to)) : undefined;
  const isShown = env.hint > 1 || env.reveal;
  const plate = (
    <>
      <button type="button" className="ch-sign" aria-label={t(WAYS[piece])} {...listen}>
        <Drawing svg={PIECES[letterOf(piece, 0)]!} />
      </button>
      <span className="ch-title">{t(TITLES[piece])}</span>
      <Pips used={used} best={best} />
      <RoundButton color="white" icon="restart" label={t(S.restart)} sound={null} disabled={isStill || used === 0 || done} onClick={restart} className="ch-restart" />
    </>
  );
  return (
    <Puzzle env={env} aspect={boardAspect(size, size, config.letters)} plate={plate}>
      {(width) => (
        <Board
          cols={size}
          rows={size}
          width={width}
          letters={config.letters}
          cells={cellsOf(field, spot)}
          moves={isStill || done || isLost ? [] : movesFrom(field, spot).map((to) => ({ from: spot.at, to }))}
          count={count}
          trace={now.trace}
          always={spot.at}
          glow={env.hint > 0 && next !== undefined ? [next] : []}
          arrows={isShown && !done && way && way.length > 0 ? [{ from: spot.at, to: way[0]!, kind: 'tip' }] : []}
          guarded={looking?.places}
          onMove={({ to }, square) => play(to, square)}
          onStray={look}
          api={api}
        >
          {looking?.isWarning && <Says where={Math.floor(looking.places[0]! / size) >= size / 2 ? 'top' : 'bottom'}>{t(S.guarded)}</Says>}
        </Board>
      )}
    </Puzzle>
  );
}
