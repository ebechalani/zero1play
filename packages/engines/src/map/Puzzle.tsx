// Pieces from a tray find their places on a map. Lands, animals and famous places all play like this.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { DragArea, DragPiece, DropTarget, useEnding, useIsAsking, useTargetView, type Drop, type Size, type StageApi, type StageEnv, type TargetView } from '@zero1/engine-sdk';
import { Board, type BoardProps } from './Board.tsx';
import type { Table } from './layout.ts';

export interface PuzzlePiece {
  id: string;
  label: string;
  /** Every place that is right. */
  homes: readonly string[];
  /** As it lies in the tray. */
  look: ReactNode;
}
export interface PuzzlePlace {
  id: string;
  label: string;
  /** Its middle on the board, in pixels, and where one may let go. */
  x: number;
  y: number;
  hit: Size;
  /** So many pieces find room. */
  room?: number;
  /** What shows the place. */
  look?(view: TargetView, isHinted: boolean): ReactNode;
}
export type Settled = ReadonlyMap<string, string>;

export interface PuzzleProps {
  env: StageEnv;
  api: StageApi;
  table: Table;
  board: Omit<BoardProps, 'frame' | 'look' | 'children'>;
  pieces: readonly PuzzlePiece[];
  places: readonly PuzzlePlace[];
  /** How the lands look, when these pieces are settled and these places glow. */
  look(settled: Settled, glows: readonly string[]): BoardProps['look'];
  /** A piece in its place, and where it lies seen from the middle of the place. */
  settledLook(pieceId: string, placeId: string, index: number): { look: ReactNode; box: { x: number; y: number } & Size };
  /** On top of the map, such as names. */
  over(settled: Settled, last: string | undefined): ReactNode;
  bar?: ReactNode;
  kind: string;
  /** Says what a place is, when it was the wrong one. */
  tellPlace(placeId: string): void;
  tellPiece(pieceId: string): void;
  /** Says that a piece is right. Resolves when that was heard. */
  tellRight(pieceId: string, placeId: string): Promise<unknown>;
  resourceOf?(pieceId: string): string | undefined;
  isFirst: boolean;
}

/** Which pieces and places a hint shows: first one piece and two places, then only the right place. */
function hintsFor(hint: number, open: readonly PuzzlePiece[], places: readonly PuzzlePlace[], free: (id: string) => boolean): { piece?: string; places: string[] } {
  if (hint < 1 || open.length === 0) return { places: [] };
  const [piece] = open;
  const right = places.filter(({ id }) => piece.homes.includes(id));
  const wrong = places.filter(({ id }) => !piece.homes.includes(id) && free(id));
  return { piece: piece.id, places: [...right, ...(hint > 1 ? [] : wrong.slice(open.length % Math.max(1, wrong.length)).slice(0, 1))].map(({ id }) => id) };
}

export function Puzzle({ env, api, table, board, pieces, places, look, settledLook, over, bar, kind, tellPlace, tellPiece, tellRight, resourceOf, isFirst }: PuzzleProps) {
  const [put, setPut] = useState<readonly { piece: string; place: string }[]>([]);
  const [told, setTold] = useState(0);
  /** Hints that belong to pieces that found their place. */
  const [used, setUsed] = useState(0);
  const area = useRef<HTMLDivElement>(null);
  const isDone = put.length === pieces.length;
  useEnding(isDone, told === pieces.length, env, api);

  const settled: Settled = new Map([
    ...(env.reveal ? pieces.map(({ id, homes }) => [id, homes[0]] as const) : []),
    ...put.map(({ piece, place }) => [piece, place] as const),
  ]);
  const inside = (place: string) => [...settled].filter(([, at]) => at === place).map(([id]) => id);
  const isFree = (place: string) => {
    const room = places.find(({ id }) => id === place)?.room ?? 1;
    // The Pacific is seen twice. When it has its piece, the other place is not empty either.
    const isSpent = room === 1 && pieces.every(({ id, homes }) => !homes.includes(place) || settled.has(id));
    return inside(place).length < room && !isSpent;
  };
  const open = pieces.filter(({ id }) => !settled.has(id));
  const hints = hintsFor(isDone ? 0 : env.hint - used, open, places, isFree);

  const drop = ({ pieceId, targetId, target }: Drop): boolean => {
    const piece = pieces.find(({ id }) => id === pieceId)!;
    const correct = piece.homes.includes(targetId);
    api.attempt({ question: pieceId, correct, resourceId: resourceOf?.(pieceId) });
    if (!correct) {
      tellPlace(targetId);
      return false;
    }
    setPut((before) => [...before, { piece: pieceId, place: targetId }]);
    setUsed(env.hint);
    api.sparkle(target);
    void tellRight(pieceId, targetId).then(() => setTold((count) => count + 1));
    return true;
  };

  // Whoever plays with keys goes on with the next piece.
  useEffect(() => {
    if (put.length === 0) return;
    const timer = setTimeout(() => {
      const now = document.activeElement;
      if (now && area.current?.contains(now) && !now.matches('.mp-tray [data-piece]')) area.current.querySelector<HTMLElement>('.mp-tray [data-piece]')?.focus({ preventScroll: true });
    }, 60);
    return () => clearTimeout(timer);
  }, [put.length]);

  const { frame, isSide, gap, tray } = table;
  return (
    <DragArea env={env} api={api} onDrop={drop} onPick={tellPiece} className="mp-puzzle">
      <div ref={area} className="mp-parts" style={{ gap }}>
        {bar}
        <div className="mp-table" data-side={isSide || undefined} style={{ gap }}>
          <Board {...board} frame={frame} look={look(settled, hints.places)}>
            {places.map((place) => (
              <Spot key={place.id} place={place} isHinted={hints.places.includes(place.id)} accepts={isFree(place.id)}>
                {inside(place.id).map((id, index) => {
                  const { look: picture, box } = settledLook(id, place.id, index);
                  return (
                    <DragPiece key={id} id={id} label={`${pieces.find((piece) => piece.id === id)!.label}, ${place.label}`} disabled className="mp-settled"
                      style={{ left: place.hit.width / 2 + box.x, top: place.hit.height / 2 + box.y, width: box.width, height: box.height, '--piece-w': `${box.width}px`, '--piece-h': `${box.height}px` } as CSSProperties}>
                      {picture}
                    </DragPiece>
                  );
                })}
              </Spot>
            ))}
            {over(settled, put.at(-1)?.piece)}
          </Board>
          <div className="mp-tray" data-kind={kind} style={{ width: tray.width, height: tray.height, gap, gridTemplateColumns: `repeat(${tray.cols}, ${tray.piece.width}px)`, gridAutoRows: tray.piece.height, '--piece-w': `${tray.piece.width}px`, '--piece-h': `${tray.piece.height}px` } as CSSProperties}>
            {pieces.map((piece, i) => (
              <span key={piece.id} className="mp-cell">
                {!settled.has(piece.id) && (
                  <DragPiece id={piece.id} label={piece.label} className="mp-piece">
                    <span className="mp-piece-in" data-hint={hints.piece === piece.id || undefined} data-invite={(isFirst && i === 0 && put.length === 0 && env.hint === 0) || undefined}>
                      {piece.look}
                    </span>
                  </DragPiece>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>
    </DragArea>
  );
}

/** Where one may let go. */
function Spot({ place: { id, label, x, y, hit, look }, isHinted, accepts, children }: { place: PuzzlePlace; isHinted: boolean; accepts: boolean; children: ReactNode }) {
  return (
    <DropTarget id={id} label={label} accepts={accepts} className="mp-spot" data-full={!accepts || undefined} style={{ left: x - hit.width / 2, top: y - hit.height / 2, width: hit.width, height: hit.height }}>
      <Sign id={id} isHinted={isHinted} isShown={accepts} look={look} />
      {children}
    </DropTarget>
  );
}
function Sign({ id, isHinted, isShown, look }: { id: string; isHinted: boolean; isShown: boolean; look: PuzzlePlace['look'] }) {
  const view = useTargetView(id);
  const isAsking = useIsAsking();
  return (
    <>
      {look?.(view, isHinted)}
      {isShown && <span className="mp-ring" data-view={view} data-hint={isHinted || undefined} data-asking={isAsking || undefined} />}
    </>
  );
}
