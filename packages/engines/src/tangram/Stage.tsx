import { useId, useMemo, useRef, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react';
import { Caption, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Board, Glow, Hollow } from './Board.tsx';
import { Invitation, Ring, TurnTable } from './Extras.tsx';
import { Face } from './Face.tsx';
import { formOf } from './forms.ts';
import type { Point } from './geometry.ts';
import { besideMiddle, planStage, roomToTurn } from './layout.ts';
import type { TangramConfig, TangramRound } from './logic.ts';
import { Piece } from './Piece.tsx';
import { matches, puzzleOf, type Part, type Puzzle } from './puzzle.ts';
import { S } from './strings.ts';
import { openPlaces } from './table.ts';
import './tangram.css';
import { useTangram } from './useTangram.ts';

/** Children can hit whatever is that big, in pixels. */
const TOUCHABLE = 52;
/** One step of a piece that is held by keys, in sides of the small square. */
const STEP = 0.5;
const ARROWS: Record<string, Point> = { ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 } };

const sizeInTray = ({ piece, start }: Part, isFree: boolean) =>
  isFree && piece.kind ? roomToTurn(piece.kind) : formOf(piece, start).box;

export function Stage({ round, roundIndex, env, api }: StageProps<TangramConfig, TangramRound>) {
  const { t, n } = useLocale();
  const puzzle = useMemo(() => puzzleOf(round), [round]);
  const { parts, places, isFree, face } = puzzle;
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const plan = useMemo(
    () => (width > 0 ? planStage({ width, height, scale: env.scale, figure: puzzle.box, sizes: parts.map((part) => sizeInTray(part, isFree)) }) : null),
    [width, height, env.scale, puzzle, parts, isFree],
  );
  const game = useTangram({ puzzle, env, api });
  const { table, chosen, dragged, carried, here, help, isActive, isDone } = game;
  const howId = useId();

  // Before anybody has touched anything, the first piece shows what to do.
  const isWaiting = roundIndex === 0 && !game.isTouched && !isDone && !env.reveal;
  const first = parts.find((part) => places.some((place) => matches(part.piece, part.start, place)));
  const firstPlace = first && places.find((place) => matches(first.piece, first.start, place));
  /** In calm mode the piece does not glide to its place. Both of them glow instead. */
  const isPointing = isWaiting && !isFree && env.reducedMotion;
  const active = chosen ?? (isWaiting && isFree ? parts[0].id : null);
  // Whoever has turned the first piece the right way sees where it goes, as long as some places are drawn.
  const ready = roundIndex === 0 && isFree && isActive && game.hasTurned && !game.hasMoved && !help && !carried ? parts.find(({ id }) => id === active) : undefined;
  const readyPlace = ready && puzzle.lines.map((i) => places[i]).find((place) => matches(ready.piece, table[ready.id], place));

  /** Pixels on the stage for a point of the figure, and back. */
  const pixels = ({ x, y }: Point): Point => ({ x: plan!.origin.x + x * plan!.unit, y: plan!.origin.y + y * plan!.unit });
  const units = ({ x, y }: Point): Point => ({ x: (x - plan!.origin.x) / plan!.unit, y: (y - plan!.origin.y) / plan!.unit });
  const homeOf = (part: Part): Point => {
    const { left, top, width, height } = formOf(part.piece, table[part.id]).box;
    const home = plan!.homes[parts.indexOf(part)];
    const size = plan!.unit * plan!.shrink;
    // The middle of a triangle is not the middle of its box.
    const aside = isFree && part.piece.kind ? besideMiddle(part.piece.kind) : 0;
    return { x: home.x + (aside - left - width / 2) * size, y: home.y - (top + height / 2) * size };
  };
  const placeOf = (part: Part): Point => (carried?.id === part.id ? pixels(carried) : table[part.id].on === 'tray' ? homeOf(part) : pixels(table[part.id]));
  const isOverTray = ({ x, y }: Point) => plan !== null && x > plan.tray.left && x < plan.tray.left + plan.tray.width && y > plan.tray.top && y < plan.tray.top + plan.tray.height;
  const onStage = ({ x, y }: Point): Point => ({ x: Math.min(width - 12, Math.max(12, x)), y: Math.min(height - 12, Math.max(12, y)) });

  const onTapBoard = (event: MouseEvent<HTMLDivElement>) => {
    if (!plan || !(event.target instanceof Element) || event.target.closest('button')) return;
    const { left, top } = event.currentTarget.getBoundingClientRect();
    const point = { x: event.clientX - left, y: event.clientY - top };
    if (isOverTray(point) && chosen) game.goHome(chosen);
    else game.send(units(point));
  };

  const onKey = (id: string, event: KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey || !plan) return;
    const isLocked = !isFree && table[id].on === 'figure';
    const arrow = ARROWS[event.key];
    const isCarried = carried?.id === id;
    if (event.key === 'Enter' || event.key === ' ') {
      if (event.repeat) return event.preventDefault();
      if (isLocked) game.tap(id);
      else if (isCarried) game.putDown();
      else game.carry(id, startOf(id));
    } else if (arrow && isCarried) game.carry(id, isFree ? stepFrom(carried, arrow) : nextPlace(puzzle, openPlaces(puzzle, table), carried, arrow));
    else if (isFree && event.key.toLowerCase() === 'r') game.turn(id, event.shiftKey ? -1 : 1);
    else if (isFree && event.key.toLowerCase() === 'f') game.flip(id);
    else if (event.key === 'Escape' && isCarried) game.letGo();
    else if ((event.key === 'Escape' || event.key === 'Delete' || event.key === 'Backspace') && isFree && table[id].on !== 'tray') game.goHome(id);
    else return;
    event.preventDefault();
  };
  /** A piece starts where it lies, or where it is needed: at the first open place, or in the middle of the figure. */
  const startOf = (id: string): Point => {
    const { on, x, y } = table[id];
    if (on !== 'tray') return { x, y };
    if (!isFree) return openPlaces(puzzle, table)[0];
    return { x: puzzle.box.left + puzzle.box.width / 2, y: puzzle.box.top + puzzle.box.height / 2 };
  };
  const stepFrom = (from: Point, arrow: Point) => units(onStage(pixels({ x: from.x + arrow.x * STEP, y: from.y + arrow.y * STEP })));

  const markOf = (id: string) => (help?.away.includes(id) ? 'away' : help?.id === id || (isPointing && first?.id === id) ? 'hint' : active === id && !isFree ? 'chosen' : null);
  const labelOf = (part: Part) => {
    const piece = t(part.name);
    const { turn } = table[part.id];
    return isFree && turn > 0 ? t(S.turned, { piece, degrees: n(turn * 45) }) : piece;
  };
  const ringed = isFree && isActive && !carried && !dragged ? parts.find(({ id }) => id === active) : undefined;

  return (
    <div ref={stage} className="tg-stage" dir="ltr" data-calm={env.reducedMotion || undefined} data-held={env.held || undefined} style={{ '--speed': env.speed } as CSSProperties} onClick={onTapBoard}>
      {plan && (
        <>
          <Board plan={plan} puzzle={puzzle} label={t(S.board, { name: t(puzzle.name) })} />
          <p id={howId} className="sr-only">
            {t(isFree ? S.howToMove : S.howToLay)}
          </p>
          {ringed && <TurnTable {...ringAround(ringed)} label={t(S.turn)} onTurn={() => game.turn(ringed.id)} />}
          <div className="tg-layer" data-done={isDone || undefined} role="group" aria-describedby={howId} style={{ '--ground': `${pixels({ x: 0, y: puzzle.box.top + puzzle.box.height }).y}px`, '--axis': `${plan.board.left + plan.board.width / 2}px` } as CSSProperties}>
            {!isFree && places.map((place, i) => <Hollow key={i} place={place} at={pixels(place)} unit={plan.unit} layer={i} coloured={puzzle.coloured} />)}
            {here && <Glow kind="here" place={{ ...parts.find(({ id }) => id === here.id)!, ...here.pose }} at={pixels(here.pose)} unit={plan.unit} layer={28} />}
            {parts.map((part, i) => {
              const { id, piece } = part;
              const spot = table[id];
              const scale = spot.on === 'tray' ? plan.shrink : 1;
              const { width, height } = formOf(piece, spot).box;
              const small = Math.min(width, height) * plan.unit * scale;
              const place = isFree ? -1 : places.findIndex(({ x, y }) => x === spot.x && y === spot.y);
              return (
                <Piece
                  key={id}
                  part={part}
                  label={labelOf(part)}
                  pose={spot}
                  paint={game.lookOf(id)}
                  plan={plan}
                  at={placeOf(part)}
                  scale={scale}
                  layer={spot.on === 'figure' ? 10 + Math.max(0, place) : active === id ? 40 : 30}
                  flat={spot.on === 'figure'}
                  floats={carried?.id === id}
                  mark={markOf(id)}
                  isLocked={!isFree && spot.on === 'figure'}
                  isActive={isActive}
                  refusals={game.refused.id === id ? game.refused.count : 0}
                  isLeftOver={isDone && spot.on === 'tray'}
                  order={i}
                  reach={spot.on === 'figure' ? 0 : Math.min(14, Math.max(0, (TOUCHABLE - small) / 2)) / scale}
                  env={env}
                  onTap={game.tap}
                  onPick={game.pick}
                  onDrag={(id, at) => game.drag(id, units(at))}
                  onDrop={(id, at) => game.drop(id, at && units(onStage(at)), at !== null && isOverTray(at))}
                  onKey={onKey}
                  onBlur={() => carried?.id === id && game.letGo()}
                />
              );
            })}
            {help && <Glow kind="hint" place={{ ...parts.find(({ id }) => id === help.id)!, ...help.spot }} at={pixels(help.spot)} unit={plan.unit} layer={29} />}
            {isPointing && firstPlace && <Glow kind="hint" place={firstPlace} at={pixels(firstPlace)} unit={plan.unit} layer={29} />}
            {isDone && <Face face={face} at={pixels(places[face.on])} unit={plan.unit} />}
          </div>
          {isWaiting && !isFree && !isPointing && first && firstPlace && (
            <Invitation part={first} place={firstPlace} plan={plan} from={homeOf(first)} />
          )}
          {ready && readyPlace && !env.reducedMotion && <Invitation part={{ ...ready, start: table[ready.id] }} place={readyPlace} plan={plan} from={homeOf(ready)} />}
          {ringed && <Ring {...ringAround(ringed)} isCalling={!game.hasTurned} flip={ringed.piece.kind === 'slant' ? { label: t(S.flip), onFlip: () => game.flip(ringed.id) } : null} side={table[ringed.id].on === 'tray' ? 'left' : 'right'} width={width} height={height} />}
          {isDone && (
            <div className="tg-name" style={{ left: plan.tray.left, top: plan.tray.top, width: plan.tray.width, height: plan.tray.height }} dir={env.dir}>
              <Caption size="lg">{t(puzzle.name)}</Caption>
            </div>
          )}
        </>
      )}
    </div>
  );

  function ringAround(part: Part) {
    const { left, top, width, height } = formOf(part.piece, table[part.id]).box;
    const size = plan!.unit * (table[part.id].on === 'tray' ? plan!.shrink : 1);
    const at = placeOf(part);
    return { at: { x: at.x + (left + width / 2) * size, y: at.y + (top + height / 2) * size }, radius: Math.max(40, (Math.max(width, height) * size) / 2 + 12) };
  }
}

/** The nearest open place in the direction of an arrow. When there is none, the next one in the row. */
function nextPlace(puzzle: Puzzle, open: Puzzle['places'], from: Point, arrow: Point): Point {
  const ahead = open
    .map((place) => ({ place, along: (place.x - from.x) * arrow.x + (place.y - from.y) * arrow.y, aside: Math.abs((place.x - from.x) * arrow.y) + Math.abs((place.y - from.y) * arrow.x) }))
    .filter(({ along }) => along > 0.05)
    .sort((a, b) => a.along + a.aside * 2 - b.along - b.aside * 2);
  if (ahead.length > 0) return ahead[0].place;
  const now = open.findIndex(({ x, y }) => x === from.x && y === from.y);
  return open.at((now + arrow.x + arrow.y) % open.length) ?? puzzle.places[0];
}
