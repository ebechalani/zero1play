import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cx } from '@zero1/ui';
import { PieceStateContext, type PieceState } from '../pieces/Tile.tsx';
import { useArea, useDragState } from './DragArea.tsx';
import type { PieceView } from './controller.ts';
import { useIsAsking } from './DropTarget.tsx';

/** What a tile inside a piece shows without being told. */
const SHOWN: Record<PieceView, PieceState> = { idle: 'idle', carried: 'idle', held: 'selected', refused: 'retry' };

export interface DragPieceProps {
  /** Unique among the pieces of the area. */
  id: string;
  /** What a screen reader calls it. */
  label: string;
  /** It stays where it is, for example because it found its place. */
  disabled?: boolean;
  /** There are plenty of these: one stays behind when a piece is taken away. */
  copy?: boolean;
  /**
   * Quick taps in a row all count. So it is with `copy`, where every tap brings one more, and it has to be for
   * a piece that stays where it is while a tap does something with it, or means the place below it.
   */
  everyTap?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Anything that can be looked at: a `PictureTile`, a `WordTile`, a picture. It must not contain buttons. */
  children: ReactNode;
}

/** Something that can be dragged, tapped and moved with keys. */
export function DragPiece({ id, label, disabled = false, copy = false, everyTap = copy, className, style, children }: DragPieceProps) {
  const { drag, helpId } = useArea();
  const view = useDragState(drag, () => drag.pieceView(id));
  const asking = useIsAsking();
  const home = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const facts = useRef({ label, disabled });

  useLayoutEffect(() => {
    facts.current = { label, disabled };
  });
  useLayoutEffect(() => drag.addPiece({ id, home: home.current!, body: body.current!, now: () => facts.current }), [drag, id]);

  return (
    <div ref={home} className={cx('z1-drag-home', className)} style={style} data-anchor={id} data-copy={copy || undefined} data-every-tap={everyTap || undefined}>
      {copy && (
        <div className="z1-drag-copy" aria-hidden inert>
          {children}
        </div>
      )}
      <div
        ref={body}
        className="z1-drag-body"
        data-piece={id}
        data-view={view}
        role="button"
        // While one piece is held, the Tab key goes through the places for it.
        tabIndex={disabled || (asking && view !== 'held') ? -1 : 0}
        aria-label={label}
        aria-pressed={view === 'held'}
        aria-disabled={disabled || undefined}
        aria-describedby={disabled ? undefined : helpId}
      >
        <PieceStateContext value={SHOWN[view]}>{children}</PieceStateContext>
      </div>
    </div>
  );
}
