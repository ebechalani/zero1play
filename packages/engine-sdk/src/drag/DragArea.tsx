import { Component, createContext, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { useT } from '@zero1/i18n';
import { cx } from '@zero1/ui';
import { ROPE, S } from '../strings.ts';
import type { StageApi, StageEnv } from '../types.ts';
import { createDragController, type DragController, type DragOptions, type Drop } from './controller.ts';
import './drag.css';

interface Area {
  drag: DragController;
  /** Id of the text that explains the keys. */
  helpId: string;
  carry: DragOptions['carry'];
}
export const AreaContext = createContext<Area | null>(null);

export function useArea(): Area {
  const area = useContext(AreaContext);
  if (!area) throw new Error('Drag pieces and drop targets need a DragArea around them.');
  return area;
}

/** Follows one fact about the drag. The component renders again only when this fact changes. */
export const useDragState = <T extends string | boolean>(drag: DragController, read: (drag: DragController) => T): T =>
  useSyncExternalStore(drag.subscribe, () => read(drag));

export interface DragAreaProps extends Omit<ComponentProps<'div'>, 'onDrop'> {
  env: Pick<StageEnv, 'tapMode' | 'reducedMotion' | 'speed' | 'paused' | 'reveal'>;
  api: Pick<StageApi, 'sfx' | 'announce'>;
  /**
   * A piece was put on a target. Return false when it does not belong there: it
   * shakes its head and flies home. Otherwise render it in its new place, and it
   * glides there from the finger.
   */
  onDrop(drop: Drop): boolean | void;
  /** A piece was dropped beside every target. It flies home by itself. */
  onMiss?(pieceId: string): void;
  /** A piece was taken, with a finger, a tap or a key. A good moment to say its name. */
  onPick?(pieceId: string): void;
  /**
   * For games in which a tap or a key is enough, because the place is known: the id of the
   * target, or null when the tap should not count. Without it, or for undefined, the child
   * is asked for a place. Dragging goes to every target as always.
   */
  placeFor?(pieceId: string): string | null | undefined;
  /** What screen readers say about moving the pieces. Needed together with `placeFor`. */
  help?: string;
  /** `rope` leaves pieces where they are. A `ConnectorLayer` inside draws a rope that follows the finger. */
  carry?: 'piece' | 'rope';
}

/**
 * The table on which pieces are moved. Everything between the tray and the targets
 * belongs inside. Dragging, tapping and keys work without anything else to do.
 */
export function DragArea({ env, api, onDrop, onMiss, onPick, placeFor, help, carry = 'piece', className, style, children, ...rest }: DragAreaProps) {
  const t = useT();
  const helpId = useId();
  const box = useRef<HTMLDivElement>(null);
  const active = !env.paused && !env.reveal;
  const words = carry === 'rope' ? ROPE : S;

  const latest = useRef<DragOptions>(null);
  const options: DragOptions = {
    active,
    tapMode: env.tapMode,
    calm: env.reducedMotion,
    speed: env.speed,
    carry,
    pick: (pieceId) => onPick?.(pieceId),
    placeFor,
    drop: onDrop,
    miss: (pieceId) => onMiss?.(pieceId),
    sound: api.sfx,
    tell: (what, piece, target = '') => api.announce(t(words[what], { piece, target })),
  };
  useLayoutEffect(() => {
    latest.current = options;
  });

  const [drag] = useState(() => createDragController(() => latest.current!));
  const area = useMemo<Area>(() => ({ drag, helpId, carry }), [drag, helpId, carry]);
  useLayoutEffect(() => drag.attach(box.current!), [drag]);
  useEffect(() => {
    if (!active) drag.cancel();
  }, [drag, active]);

  return (
    <AreaContext value={area}>
      <Glide drag={drag}>
        <div ref={box} tabIndex={-1} className={cx('z1-drag-area', className)} style={{ '--z1-speed': env.speed, ...style } as CSSProperties} data-carry={carry} {...rest}>
          {children}
          <span id={helpId} hidden>
            {help ?? t(words.howToMove)}
          </span>
        </div>
      </Glide>
    </AreaContext>
  );
}

/** Sees every change of the table just before and just after it happens. Only class components can do that. */
class Glide extends Component<{ drag: DragController; children: ReactNode }> {
  override getSnapshotBeforeUpdate() {
    this.props.drag.look();
    return null;
  }
  override componentDidUpdate() {
    // Layouts that measure themselves render once more right after this, still before anything is painted.
    queueMicrotask(this.props.drag.glide);
  }
  override render() {
    return this.props.children;
  }
}
