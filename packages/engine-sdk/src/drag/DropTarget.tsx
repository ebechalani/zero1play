import { useLayoutEffect, useRef, type ComponentProps } from 'react';
import { useT } from '@zero1/i18n';
import { cx } from '@zero1/ui';
import { ROPE, S } from '../strings.ts';
import type { TargetView } from './controller.ts';
import { useArea, useDragState } from './DragArea.tsx';

export interface TargetOptions {
  /** Unique among the targets of the area. */
  id: string;
  /** What a screen reader calls the place. */
  label: string;
  /** Which pieces may be put here. Others pass over it. False for a place that is full. */
  accepts?: boolean | ((pieceId: string) => boolean);
  /** How high a piece hovers while keys carry it here: 0 is the upper edge of the place, 1 the lower one. Otherwise a little above the middle. */
  waitAt?: number;
}

/** How a target sees what is in hand. For places that look different, also deep inside a `DropTarget`. */
export function useTargetView(id: string): TargetView {
  const { drag } = useArea();
  return useDragState(drag, () => drag.targetView(id));
}

/** True while something was taken with a tap or a key and waits for a place. */
export function useIsAsking(): boolean {
  const { drag } = useArea();
  return useDragState(drag, () => drag.isAsking());
}

export interface DropTargetProps extends TargetOptions, Omit<ComponentProps<'div'>, 'id'> {}

/** A place for pieces, without a look of its own. `DropZone` is the one that children know. */
export function DropTarget({ id, label, accepts = true, waitAt, className, children, ...rest }: DropTargetProps) {
  const { drag, carry } = useArea();
  const t = useT();
  const view = useTargetView(id);
  const asking = useIsAsking();
  const element = useRef<HTMLDivElement>(null);
  const facts = useRef({ label, accepts, waitAt });

  useLayoutEffect(() => {
    facts.current = { label, accepts, waitAt };
  });
  useLayoutEffect(() => drag.addTarget({ id, element: element.current!, now: () => facts.current }), [drag, id]);

  return (
    <div ref={element} className={cx('z1-target', className)} data-target={id} data-anchor={id} data-view={view} {...rest}>
      {children}
      {asking && view !== 'idle' && <div className="z1-target-place" data-place={id} role="button" tabIndex={0} aria-label={t((carry === 'rope' ? ROPE : S).putHere, { target: label })} />}
    </div>
  );
}
