import { useRef, type CSSProperties, type ReactNode } from 'react';
import { DragArea, type DragAreaProps } from '../drag/DragArea.tsx';
import { DragPiece } from '../drag/DragPiece.tsx';
import { DropTarget } from '../drag/DropTarget.tsx';
import { growthOf } from '../layout/fitGrid.ts';
import { PieceGrid } from '../layout/PieceGrid.tsx';
import { useStageSize } from '../shared/useStageSize.ts';
import type { StageEnv } from '../types.ts';
import { ConnectorLayer, type RopeLink } from './ConnectorLayer.tsx';
import './connect.css';
import { planColumns } from './rope.ts';

export interface RopeEnd {
  /** Unique on both sides together. */
  id: string;
  /** What a screen reader calls it. */
  label: string;
  /** Its rope is tied. It takes no other one. */
  done?: boolean;
  /** Something to look at: a `PictureTile` or a `WordTile`, without `onPress`. */
  children: ReactNode;
}

export interface RopeSide {
  ends: readonly RopeEnd[];
  /** Width of a piece divided by its height: 1 for pictures, about 2.4 for words. */
  aspect?: number;
}

export interface RopeBoardProps extends Pick<DragAreaProps, 'env' | 'api' | 'onPick' | 'onMiss'> {
  env: DragAreaProps['env'] & Pick<StageEnv, 'scale'>;
  /** The column where reading starts, and the one at the other side. */
  start: RopeSide;
  end: RopeSide;
  links: readonly RopeLink[];
  /**
   * A rope was pulled from one side to the other. The ids always come in the order of
   * the columns, whichever end was pulled. Return false when the two do not belong
   * together: the rope springs back. Otherwise add them to `links`.
   */
  onConnect(startId: string, endId: string, target: HTMLElement): boolean | void;
}

/** The height that a piece would like to have on a tablet, in pixels. */
const USUAL_HEIGHT = 170;

/** Two columns that are connected with ropes. Ropes can be pulled from both sides, and with taps and keys. */
export function RopeBoard({ env, api, start, end, links, onConnect, onPick, onMiss }: RopeBoardProps) {
  const room = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(room);
  const sides = [start, end] as const;
  const isAtStart = (id: string) => start.ends.some((each) => each.id === id);
  // The edge keeps rings and signs of the outer pieces inside.
  const { columns, between } = planColumns(
    width - 24,
    height - 24,
    [
      { count: start.ends.length, aspect: start.aspect ?? 1 },
      { count: end.ends.length, aspect: end.aspect ?? 1 },
    ],
    USUAL_HEIGHT * env.scale * growthOf({ width, height }),
  );

  return (
    <DragArea
      env={env}
      api={api}
      carry="rope"
      onPick={onPick}
      onMiss={onMiss}
      onDrop={({ pieceId, targetId, target }) => (isAtStart(pieceId) ? onConnect(pieceId, targetId, target) : onConnect(targetId, pieceId, target))}
    >
      <div ref={room} className="z1-rope-board" style={{ columnGap: between } as CSSProperties}>
        {width > 0 &&
          sides.map(({ ends }, i) => (
            <PieceGrid key={i} grid={columns[i]} className="z1-rope-side">
              {ends.map(({ id, label, done = false, children }) => (
                <DropTarget key={id} id={id} label={label} accepts={(other) => !done && isAtStart(other) !== (i === 0)}>
                  <DragPiece id={id} label={label} disabled={done}>
                    {children}
                  </DragPiece>
                  <i className="z1-rope-socket" data-socket />
                </DropTarget>
              ))}
            </PieceGrid>
          ))}
        <ConnectorLayer links={links} />
      </div>
    </DragArea>
  );
}
