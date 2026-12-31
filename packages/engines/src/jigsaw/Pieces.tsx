// The jigsaw: a frame in the middle of the table, and pieces around it.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { DragArea, DragPiece, DropTarget, useStageSize, type Drop, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { nextPiece } from './advise.ts';
import { cellAspect, chooseGrid, clamp, countOf, scatter, serve, setTable, type Choice, type Room, type Spot } from './layout.ts';
import { Lid } from './Lid.tsx';
import type { JigsawConfig, PiecesRound } from './logic.ts';
import { PieceCanvas } from './PieceCanvas.tsx';
import { PuzzlePicture, type Painter } from './PuzzlePicture.tsx';
import { cutPicture, neighbours, outline, straightSides } from './shapes.ts';
import { S } from './strings.ts';
import { useFinale } from './useFinale.ts';

/** Milliseconds for which the frame shows the picture after a touch on the lid. */
const LOOK = 2600;
/** A piece belongs to its own place when it is let go this close to it, in shares of a piece. */
const REACH = 0.62;

const idOf = (piece: number) => `piece-${piece}`;
const placeOf = (piece: number) => `place-${piece}`;
const numberIn = (id: string) => Number(id.split('-')[1]);

/** Five notes that sound well together in any order: the picture is a small instrument. */
const TUNE = [0, 2, 4, 7, 9];

/** The room on the table. Its edge is part of the stage. */
const inside = ({ width, height }: Room): Room => ({ width: width - 12, height: height - 12 });

export interface PiecesProps extends Omit<StageProps<JigsawConfig, PiecesRound>, 'roundIndex' | 'roundCount'> {
  isFirst: boolean;
}

export function Pieces({ config, round, isFirst, env, api }: PiecesProps) {
  const { t, n } = useLocale();
  const box = useRef<HTMLDivElement>(null);
  const size = useStageSize(box);
  const resource = env.resource(round.pictureId);
  const isScene = resource?.kind === 'background';
  const { guide } = config.levels[env.difficulty];
  const hasLid = guide !== 'picture';

  const [painter, setPainter] = useState<Painter | null>(null);
  /** In the order in which they found their places. */
  const [placed, setPlaced] = useState<number[]>([]);
  const [inHand, setInHand] = useState<number | null>(null);
  const [isLooking, setLooking] = useState(false);
  /** Decided with the first touch: a phone that is turned later must not cut the picture again. */
  const [choice, setChoice] = useState<(Choice & { size: Room }) | null>(null);
  const isUntouched = placed.length === 0 && inHand === null;
  if (size.width > 0 && choice?.size !== size && (!choice || (isUntouched && !env.reveal))) setChoice({ ...chooseGrid(inside(size), round, isScene, hasLid), size });
  const { isWhole, finish } = useFinale(resource, env, api);

  useEffect(() => {
    if (!isLooking) return;
    const timer = setTimeout(() => setLooking(false), LOOK / env.speed);
    return () => clearTimeout(timer);
  }, [isLooking, env.speed]);

  const { hint, reveal } = env;
  const game = useMemo(() => {
    if (!choice) return null;
    const { grid, served } = choice;
    const count = countOf(grid);
    const all = round.order.filter((piece) => piece < count);
    // When half of the pieces wait, those of the edge come first, as clever people do it.
    const order = served < count ? all.toSorted((a, b) => Math.sign(straightSides(b, grid)) - Math.sign(straightSides(a, grid))) : all;
    return { ...choice, count, order, cut: cutPicture(round.seed, grid) };
  }, [choice, round]);
  const table = useMemo(
    () => choice && setTable(inside(size), { grid: choice.grid, aspect: cellAspect(choice.grid, isScene), spots: choice.served + Number(hasLid), mirrored: env.dir === 'rtl' }),
    [choice, size, isScene, hasLid, env.dir],
  );
  const paths = useMemo(() => game && table && game.order.toSorted((a, b) => a - b).map((piece) => outline(game.cut, piece, table.cell.width, table.cell.height)), [game, table]);
  const lie = useMemo(() => (choice && table ? scatter(round.seed, choice.served, Math.min(table.cell.width, table.cell.height)) : []), [choice, table, round.seed]);

  if (!game || !table || !paths) return <div ref={box} className="jig-stage" />;

  const { grid, count, order } = game;
  const { cell, picture, rim, spots } = table;
  const { cols, rows } = grid;
  const aspect = (cell.width * cols) / (cell.height * rows);
  const done = new Set(reveal ? order : placed);
  const { table: onTable, waiting } = serve(order, game.served, placed);
  const free = onTable.filter((piece): piece is number => piece !== null && !done.has(piece));
  const next = nextPiece(free, placed, grid);
  const helped = inHand !== null && free.includes(inHand) ? inHand : next;
  const isInviting = isFirst && isUntouched && hint === 0 && !reveal && !env.paused;

  const at = (piece: number): Spot => ({ x: (piece % cols) * cell.width, y: Math.floor(piece / cols) * cell.height });

  /** Whether a piece that was put on the place beside its own was meant for its own. */
  const isClose = (piece: number, target: HTMLElement) => {
    const frame = target.parentElement!;
    const [body, own] = [box.current!.querySelector(`[data-piece="${idOf(piece)}"]`), frame.querySelector(`[data-target="${placeOf(piece)}"]`)];
    if (!body || !own) return false;
    const [a, b] = [body.getBoundingClientRect(), own.getBoundingClientRect()];
    return Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2) < Math.min(b.width, b.height) * REACH;
  };

  /** The pieces around a new one feel the click. */
  const click = (piece: number, frame: Element) => {
    const beside = neighbours(piece, grid).filter((other) => done.has(other));
    if (beside.length === 0) return;
    api.note(79 + beside.length * 2, { instrument: 'woodblock', volume: 0.6 });
    if (env.reducedMotion) return;
    for (const other of beside) {
      const [from, to] = [at(piece), at(other)];
      const push = `translate(${Math.sign(to.x - from.x) * 5}%, ${Math.sign(to.y - from.y) * 5}%)`;
      frame.querySelector(`[data-target="${placeOf(other)}"] .jig-piece`)?.animate([{ transform: 'none' }, { transform: push }, { transform: 'none' }], { duration: 260 / env.speed, delay: 90 / env.speed, easing: 'ease-out' });
    }
  };

  /** A piece that lies in its place answers a touch, too. */
  const play = (touched: Element) => {
    const [place, body] = [touched.closest<HTMLElement>('[data-target]'), touched.closest('[data-target]')?.querySelector('.jig-piece')];
    if (!place || !body || inHand !== null || env.paused || reveal) return;
    const piece = numberIn(place.dataset.target!);
    api.note(60 + TUNE[piece % cols % TUNE.length] + 12 * ((rows - 1 - Math.floor(piece / cols)) % 2), { instrument: 'marimba' });
    if (!env.reducedMotion) body.animate([{ transform: 'none' }, { transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 260 / env.speed, easing: 'ease-out' });
  };

  const drop = ({ pieceId, targetId, target }: Drop) => {
    const piece = numberIn(pieceId);
    const correct = targetId === placeOf(piece) || isClose(piece, target);
    api.attempt({ question: pieceId, correct });
    setInHand(null);
    if (!correct) return false;
    const now = [...placed, piece];
    setPlaced(now);
    click(piece, target.parentElement!);
    if (now.length === count) finish();
    else api.sparkle(target.parentElement!.querySelector(`[data-target="${placeOf(piece)}"]`));
  };

  const vars = { '--piece-w': `${cell.width}px`, '--piece-h': `${cell.height}px`, '--piece-round': 0.12, '--rim': `${rim}px` } as CSSProperties;
  const draw = (piece: number, isLoose: boolean) => <PieceCanvas painter={painter} path={paths[piece]} piece={piece} grid={grid} cell={cell} isLoose={isLoose} />;
  /** The whole picture comes to the middle of the empty table, as large as it can be. */
  const room = inside(size);
  const frame = { width: cell.width * cols + rim * 2, height: cell.height * rows + rim * 2 };
  const show = {
    '--show-x': `${Math.round(room.width / 2 - picture.x + rim - frame.width / 2)}px`,
    '--show-y': `${Math.round(room.height / 2 - picture.y + rim - frame.height / 2)}px`,
    '--show-size': clamp(Math.min(room.width / frame.width, room.height / frame.height) * 0.97, 1, 1.7),
  };
  const showsPicture = guide === 'picture' || hint > 0;

  return (
    <div ref={box} className="jig-stage">
      <DragArea env={env} api={api} className="jig-table" dir="ltr" style={vars} onDrop={drop} onPick={(id) => setInHand(numberIn(id))} onMiss={() => setInHand(null)}>
        <div
          className="jig-frame"
          data-whole={isWhole || reveal || undefined}
          data-look={isLooking || undefined}
          data-guide={showsPicture ? 'picture' : guide}
          onPointerDown={({ target }) => play(target as Element)}
          style={{ left: picture.x, top: picture.y, width: cell.width * cols, height: cell.height * rows, ...show } as CSSProperties}
        >
          <span className="jig-wood" />
          <PuzzlePicture resource={resource} seed={round.seed} aspect={aspect} className="jig-ghost" onPainter={(next) => setPainter(() => next)} />
          <svg className="jig-lines" viewBox={`0 0 ${cell.width * cols} ${cell.height * rows}`} aria-hidden>
            {guide !== 'none' && paths.map((path, piece) => <path key={piece} d={path} transform={`translate(${at(piece).x} ${at(piece).y})`} />)}
            {!done.has(helped ?? -1) && helped !== null && (hint > 1 || (isInviting && showsPicture)) && <path className="jig-here" d={paths[helped]} transform={`translate(${at(helped).x} ${at(helped).y})`} />}
          </svg>
          {paths.map((_, piece) => (
            <DropTarget
              key={piece}
              id={placeOf(piece)}
              label={t(S.place, { n: n(piece + 1) })}
              accepts={!done.has(piece)}
              className="jig-place"
              style={{ left: at(piece).x, top: at(piece).y, width: cell.width, height: cell.height }}
            >
              {done.has(piece) && (
                <DragPiece id={idOf(piece)} label={t(S.piece, { n: n(piece + 1) })} disabled>
                  <span className="jig-piece">{draw(piece, false)}</span>
                </DragPiece>
              )}
            </DropTarget>
          ))}
          <span className="jig-shine" />
          {waiting.length > 0 && !reveal && (
            <span className="jig-waiting" role="img" aria-label={t(S.waiting, { n: n(waiting.length) })}>
              +{n(waiting.length)}
            </span>
          )}
        </div>

        {hasLid && !isWhole && !reveal && (
          <Lid
            resource={resource} seed={round.seed} aspect={aspect} label={t(S.look)}
            width={Math.min(cell.width * 1.24, cell.height * 1.2 * aspect)}
            style={{ left: spots[0].x + cell.width / 2, top: spots[0].y + cell.height / 2 }}
            onPress={() => {
              if (env.paused || reveal) return;
              api.sfx('open');
              setLooking(true);
            }}
          />
        )}
        {onTable.map((piece, i) => {
          if (piece === null || done.has(piece)) return null;
          const spot = spots[i + Number(hasLid)];
          return (
            <DragPiece key={piece} id={idOf(piece)} label={t(S.piece, { n: n(piece + 1) })} className="jig-home" style={{ position: 'absolute', left: spot.x + lie[i].x, top: spot.y + lie[i].y }}>
              <span className="jig-piece" data-loose data-hint={(piece === helped && hint > 0) || undefined} data-invite={(isInviting && piece === next) || undefined}>
                {draw(piece, true)}
              </span>
            </DragPiece>
          );
        })}
      </DragArea>
    </div>
  );
}
