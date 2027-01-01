// The jigsaw: a frame in the middle of the table, and pieces around it.
import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from 'react';
import { DragArea, DragPiece, DropTarget, useShownSteps, useStageSize, type Drop, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { nextPiece, wayToEnd } from './advise.ts';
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
/** Between two pieces of the shown solution. */
const SHOWN = 700;
/** A piece belongs to its own place when it is let go this close to it, in shares of a piece. */
const REACH = 0.62;

const idOf = (piece: number) => `piece-${piece}`;
const placeOf = (piece: number) => `place-${piece}`;
const numberIn = (id: string) => Number(id.split('-')[1]);

/** Five notes that sound well together in any order: the picture is a small instrument. */
const TUNE = [0, 2, 4, 7, 9];

/** A piece that was taken with a tap can be put back without a word to the game, so the table itself is asked. */
const isHandEmpty = (table: HTMLElement | null) => !table?.querySelector('[data-piece]:is([data-view="held"], [data-view="carried"])');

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
  /** The piece that the last hint was about. First it glows itself, then its place does as well. */
  const [aid, setAid] = useState<{ piece: number; withPlace: boolean } | null>(null);
  const [isLooking, setLooking] = useState(false);
  /** Decided with the first touch: a phone that is turned later must not cut the picture again. */
  const [choice, setChoice] = useState<(Choice & { size: Room }) | null>(null);
  const isUntouched = placed.length === 0 && inHand === null;
  if (size.width > 0 && choice?.size !== size && (!choice || (isUntouched && !env.reveal))) setChoice({ ...chooseGrid(inside(size), round, isScene, hasLid), size });
  const { isWhole, finish } = useFinale(resource, env, api);

  useEffect(() => {
    if (!isLooking || env.held) return;
    const timer = setTimeout(() => setLooking(false), LOOK / env.speed);
    return () => clearTimeout(timer);
  }, [isLooking, env.speed, env.held]);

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

  // The solution goes on from what the child has done, piece by piece.
  const rest = useMemo(() => (game && reveal ? wayToEnd(game.order, game.served, placed, game.grid) : []), [game, reveal, placed]);
  const shown = useShownSteps(rest.length, SHOWN, env);
  const onShown = useEffectEvent(() => {
    api.sfx('drop');
    if (shown === rest.length) finish();
  });
  useEffect(() => {
    if (shown > 0) onShown();
  }, [shown]);

  const onHint = useEffectEvent(() => {
    if (!game || reveal || isWhole) return;
    const free = serve(game.order, game.served, placed).table.filter((piece): piece is number => piece !== null);
    // Whoever holds a piece already wants to know where it goes.
    const held = isHandEmpty(box.current) ? null : inHand;
    const before = aid && free.includes(aid.piece) ? aid.piece : null;
    const piece = held ?? before ?? nextPiece(free, placed, game.grid);
    if (piece === null) return;
    const withPlace = piece === held || piece === before;
    setAid({ piece, withPlace });
    void api.say(t(withPlace ? S.hintPlace : S.hintPiece));
  });
  const isReady = game !== null;
  useEffect(() => {
    if (hint > 0 && isReady) onHint();
  }, [hint, isReady]);

  if (!game || !table || !paths) return <div ref={box} className="jig-stage" />;

  const { grid, count, order } = game;
  const { cell, picture, rim, spots } = table;
  const { cols, rows } = grid;
  const aspect = (cell.width * cols) / (cell.height * rows);
  const lying = [...placed, ...rest.slice(0, shown)];
  const done = new Set(lying);
  const { table: onTable, waiting } = serve(order, game.served, lying);
  const free = onTable.filter((piece): piece is number => piece !== null && !done.has(piece));
  const next = nextPiece(free, placed, grid);
  const helped = aid && free.includes(aid.piece) ? aid : null;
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
    if (!place || !body || !isHandEmpty(box.current) || env.paused || reveal) return;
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
  const showsPicture = guide === 'picture' || helped !== null;
  const glowing = helped?.withPlace ? helped.piece : isInviting && showsPicture ? next : null;

  return (
    <div ref={box} className="jig-stage">
      <DragArea env={env} api={api} className="jig-table" dir="ltr" style={vars} onDrop={drop} onPick={(id) => setInHand(numberIn(id))} onMiss={() => setInHand(null)}>
        <div
          className="jig-frame"
          data-whole={isWhole || undefined}
          data-held={env.held || undefined}
          data-look={isLooking || undefined}
          data-guide={showsPicture ? 'picture' : guide}
          onPointerDown={({ target }) => play(target as Element)}
          style={{ left: picture.x, top: picture.y, width: cell.width * cols, height: cell.height * rows, ...show } as CSSProperties}
        >
          <span className="jig-wood" />
          <PuzzlePicture resource={resource} seed={round.seed} aspect={aspect} className="jig-ghost" onPainter={(next) => setPainter(() => next)} />
          <svg className="jig-lines" viewBox={`0 0 ${cell.width * cols} ${cell.height * rows}`} aria-hidden>
            {guide !== 'none' && paths.map((path, piece) => <path key={piece} d={path} transform={`translate(${at(piece).x} ${at(piece).y})`} />)}
            {glowing !== null && <path className="jig-here" d={paths[glowing]} transform={`translate(${at(glowing).x} ${at(glowing).y})`} />}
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
              <span className="jig-piece" data-loose data-hint={piece === helped?.piece || undefined} data-invite={(isInviting && piece === next) || undefined}>
                {draw(piece, true)}
              </span>
            </DragPiece>
          );
        })}
      </DragArea>
    </div>
  );
}
