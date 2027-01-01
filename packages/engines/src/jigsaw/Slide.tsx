// The sliding puzzle: a tile beside the empty place is pushed, pulled or tapped, and moves into it.
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { useShownSteps, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { cellAspect, slideRoom } from './layout.ts';
import { Lid } from './Lid.tsx';
import type { JigsawConfig, SlideRound } from './logic.ts';
import { PieceCanvas } from './PieceCanvas.tsx';
import { PuzzlePicture, type Painter } from './PuzzlePicture.tsx';
import { tileOutline } from './shapes.ts';
import { afterMove, isSolved, movable, move, pushed, solvedBoard, wayHome, type Board } from './slide.ts';
import { S } from './strings.ts';
import { useFinale } from './useFinale.ts';

/** Milliseconds. The picture is whole for a moment, and then everybody sees how it is mixed. */
const BEFORE_MIXING = 650;
const MIXING = 1500;
/** Nobody can follow sixty moves in a few seconds. So a long way begins with one leap, and the last moves can be seen one by one. */
const FOLLOWED = 12;
const SHOWN = 420;
/** The second hint shows so many steps, one after the other. */
const LEAD = 6;
/** So far a finger has to pull a tile, in shares of a tile. Less than `TREMBLE` pixels is a tap. */
const FAR_ENOUGH = 0.28;
const TREMBLE = 7;
/** A child who needs more moves than this was looking for the way for a while. */
const budgetFor = (shortest: number) => shortest * 3 + 10;

/** What an arrow key does: the tile on this side of the empty place moves in its direction. */
const ARROWS: Record<string, [col: number, row: number]> = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

const follow = (board: Board, cols: number, way: readonly number[]) => way.reduce<Board>((now, tile) => move(now, cols, tile), board);

/** A tile that no finger holds any more. */
function release(element: HTMLElement | null | undefined) {
  element?.removeAttribute('data-held');
  element?.style.removeProperty('--pull-x');
  element?.style.removeProperty('--pull-y');
}

interface Position {
  board: Board;
  /** A way to the whole picture. */
  way: readonly number[];
  /** Nobody has to look for a better way: it was found, and followed since. */
  isBest?: boolean;
}
/** A tile that follows a finger, with everything it pushes. */
interface Pull {
  pointerId: number;
  tile: number;
  from: { x: number; y: number };
  tiles: number[];
  /** The direction to the empty place. */
  towards: { x: number; y: number };
  share: number;
}

export function Slide({ config, round, env, api }: Omit<StageProps<JigsawConfig, SlideRound>, 'roundIndex' | 'roundCount'>) {
  const { cols, rows } = round;
  const { t, n } = useLocale();
  const box = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const size = useStageSize(box);
  const resource = env.resource(round.pictureId);
  const [painter, setPainter] = useState<Painter | null>(null);
  const [position, setPosition] = useState<Position>({ board: round.board, way: round.solution });
  const [moves, setMoves] = useState(0);
  /** Help goes on until so many moves were made. */
  const [helpedTo, setHelpedTo] = useState(0);
  /** How much of the mixing has been shown. */
  const [mixed, setMixed] = useState(env.reducedMotion || env.hint > 0 || env.reveal ? round.solution.length : 0);
  const pull = useRef<Pull | null>(null);
  const { isWhole, finish } = useFinale(resource, env, api);

  const isMixing = mixed < round.solution.length && !env.reveal;
  const { reveal, speed, reducedMotion, hint } = env;
  useEffect(() => {
    if (!isMixing || !painter || env.paused) return;
    const timer = setTimeout(() => setMixed(mixed + 1), (mixed === 0 ? BEFORE_MIXING : MIXING / round.solution.length) / speed);
    return () => clearTimeout(timer);
  }, [isMixing, mixed, painter, round, speed, env.paused]);

  const [seenHint, setSeenHint] = useState(0);
  if (hint !== seenHint) {
    setSeenHint(hint);
    setHelpedTo(moves + (hint > 1 ? LEAD : 1));
  }
  const isHelping = !isWhole && !reveal && !isMixing && moves < helpedTo;
  const best = useMemo(() => (!isHelping && !reveal ? null : position.isBest ? position.way : wayHome(position.board, cols, position.way)), [isHelping, reveal, position, cols]);

  const steps = reveal && best ? best.length : 0;
  const followed = Math.min(steps, FOLLOWED);
  const shown = useShownSteps(followed, SHOWN, env);
  const onShown = useEffectEvent(() => {
    api.sfx('step');
    if (shown === followed) finish();
  });
  useEffect(() => {
    if (shown > 0) onShown();
  }, [shown]);

  const canPlay = !env.paused && !reveal && !isWhole;
  // A menu opens while a tile follows a finger: it goes back, and the finger has lost it.
  useLayoutEffect(() => {
    if (canPlay || !pull.current) return;
    for (const tile of pull.current.tiles) release(plate.current?.querySelector<HTMLElement>(`[data-tile="${tile}"]`));
    pull.current = null;
  }, [canPlay]);

  const isScene = resource?.kind === 'background';
  // On an upright screen a square part of the landscape gives larger tiles.
  const room = useMemo(() => (size.width > 0 ? slideRoom(size, round, cellAspect(round, isScene && size.width > size.height)) : null), [size, round, isScene]);
  if (!room) return <div ref={box} className="jig-stage" />;

  const { cell, rim, lid } = room;
  const aspect = (cell.width * cols) / (cell.height * rows);
  const board = isMixing
    ? follow(solvedBoard(cols, rows), cols, round.solution.toReversed().slice(0, mixed))
    : reveal && best
      ? follow(position.board, cols, best.slice(0, shown && steps - followed + shown))
      : position.board;
  const free = new Set(movable(board, cols));
  const [helped] = isHelping && best ? best : [];

  const tileAt = (tile: number) => plate.current!.querySelector<HTMLElement>(`[data-tile="${tile}"]`);
  /** From a tile to the empty place, in steps of one. */
  const directionOf = (tile: number) => {
    const [from, hole] = [board.indexOf(tile), board.indexOf(0)];
    return { x: Math.sign((hole % cols) - (from % cols)), y: Math.sign(Math.floor(hole / cols) - Math.floor(from / cols)) };
  };

  const slide = (tiles: readonly number[]) => {
    const start: Position = best ? { ...position, way: best, isBest: true } : position;
    const now = tiles.reduce<Position>(({ board, way, isBest }, tile) => ({ board: move(board, cols, tile), way: afterMove(way, tile), isBest: isBest && way[0] === tile }), start);
    const count = moves + tiles.length;
    setPosition(now);
    setMoves(count);
    api.sfx('step');
    api.announce(t(S.moved, { n: n(tiles.at(-1)!) }));
    const budget = budgetFor(round.solution.length);
    if (isSolved(now.board)) {
      if (count <= budget) api.attempt({ question: 'way', correct: true, quiet: true });
      api.attempt({ question: 'picture', correct: true });
      finish();
    } else if (moves <= budget && count > budget) {
      // It only counts for the stars. No move is wrong, so nobody says so.
      api.attempt({ question: 'way', correct: false, quiet: true });
    }
  };

  /** It is stuck, and says so. */
  const refuse = (tile: number) => {
    api.sfx('bump');
    if (reducedMotion) return;
    const lean = [0, -4, 4, -3, 2, 0].map((x) => ({ transform: `translateX(${x}%)` }));
    tileAt(tile)?.firstElementChild?.animate(lean, { duration: 340 / speed });
  };
  const press = (tile: number) => {
    const tiles = pushed(board, cols, tile);
    if (tiles.length > 0) slide(tiles);
    else refuse(tile);
  };

  const shift = ({ tiles, towards }: Pull, share: number) => {
    for (const tile of tiles) {
      const element = tileAt(tile);
      if (!element) continue;
      element.toggleAttribute('data-held', share > 0);
      element.style.setProperty('--pull-x', `${towards.x * share * cell.width}px`);
      element.style.setProperty('--pull-y', `${towards.y * share * cell.height}px`);
    }
  };
  const down = (tile: number) => (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || pull.current) return;
    if (!canPlay) return;
    if (isMixing) return setMixed(round.solution.length);
    event.currentTarget.setPointerCapture(event.pointerId);
    pull.current = { pointerId: event.pointerId, tile, from: { x: event.clientX, y: event.clientY }, tiles: pushed(board, cols, tile), towards: directionOf(tile), share: 0 };
  };
  const drag = (event: PointerEvent) => {
    const held = pull.current;
    if (held?.pointerId !== event.pointerId || held.tiles.length === 0) return;
    const zoom = plate.current!.getBoundingClientRect().width / plate.current!.offsetWidth || 1;
    const way = ((event.clientX - held.from.x) * held.towards.x) / cell.width + ((event.clientY - held.from.y) * held.towards.y) / cell.height;
    held.share = Math.min(1, Math.max(0, way / zoom));
    shift(held, held.share);
  };
  const up = (event: PointerEvent) => {
    const held = pull.current;
    if (held?.pointerId !== event.pointerId) return;
    pull.current = null;
    shift(held, 0);
    if (!canPlay || event.type === 'pointercancel') return;
    const wasTap = Math.hypot(event.clientX - held.from.x, event.clientY - held.from.y) < TREMBLE;
    if (wasTap || held.share > FAR_ENOUGH) press(held.tile);
    // Pulled to where there is no room.
    else if (held.share === 0) refuse(held.tile);
  };
  const key = (event: KeyboardEvent) => {
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault();
    event.stopPropagation();
    if (!canPlay || isMixing) return;
    const hole = board.indexOf(0);
    const [col, row] = [(hole % cols) + arrow[0], Math.floor(hole / cols) + arrow[1]];
    if (col < 0 || row < 0 || col >= cols || row >= rows) return;
    const tile = board[row * cols + col];
    slide([tile]);
    tileAt(tile)?.focus({ preventScroll: true });
  };

  const path = tileOutline(cell.width, cell.height);
  const vars = { '--piece-w': `${cell.width}px`, '--piece-h': `${cell.height}px`, '--rim': `${rim}px`, '--pace': `${(isMixing ? 90 : 190) / speed}ms` } as CSSProperties;
  return (
    <div ref={box} className="jig-stage" dir="ltr" style={vars}>
      <div
        ref={plate}
        className="jig-frame jig-plate"
        role="group"
        aria-label={t(S.board)}
        data-whole={isWhole || undefined}
        data-held={env.held || undefined}
        style={{ left: room.picture.x, top: room.picture.y, width: cell.width * cols, height: cell.height * rows }}
        onKeyDown={key}
        onPointerMove={drag}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <span className="jig-wood" />
        <PuzzlePicture resource={resource} seed={round.seed} aspect={aspect} className="jig-ghost" onPainter={(next) => setPainter(() => next)} />
        {solvedBoard(cols, rows).slice(0, -1).map((tile) => {
          const place = board.indexOf(tile);
          const canMove = free.has(tile);
          const towards = directionOf(tile);
          return (
            <button
              key={tile}
              type="button"
              className="jig-tile"
              data-tile={tile}
              data-hint={helped === tile || undefined}
              data-invite={(moves === 0 && canMove && !isMixing && hint === 0 && canPlay) || undefined}
              tabIndex={canMove ? 0 : -1}
              aria-label={t(canMove ? S.tile : S.stuck, { n: n(tile) })}
              style={{ '--col': place % cols, '--row': Math.floor(place / cols), '--to-x': towards.x, '--to-y': towards.y } as CSSProperties}
              onPointerDown={down(tile)}
              // A pointer was heard already. This is a key or a screen reader.
              onClick={({ detail }) => detail === 0 && canPlay && !isMixing && press(tile)}
            >
              <span className="jig-tile-body">
                <PieceCanvas painter={painter} path={path} piece={tile - 1} grid={round} cell={cell} isLoose />
                {config.numbers && <b>{n(tile)}</b>}
              </span>
            </button>
          );
        })}
        <span className="jig-shine" />
      </div>
      <Lid
        resource={resource} seed={round.seed} aspect={aspect} label={t(S.look)} width={lid.width}
        style={{ left: lid.x, top: lid.y }}
        onPress={() => {
          if (!canPlay || !resource) return;
          void api.sayResource(resource);
        }}
      />
    </div>
  );
}
