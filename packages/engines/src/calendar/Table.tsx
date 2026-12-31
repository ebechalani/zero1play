import { useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import { useStageSize, type StageEnv } from '@zero1/engine-sdk';
import { Paints } from './Paints.tsx';
import { planRoom, type Panel, type Room } from './room.ts';

interface TableProps {
  env: StageEnv;
  panels: readonly Panel[];
  /** Weeks on the longest page that can be opened. The calendar keeps its size when it is turned. */
  rows: number;
  page(room: Room): ReactNode;
  children(direction: Panel['direction']): ReactNode;
  /** Something to choose from lies close to the hands, below the calendar. */
  isTray?: boolean;
}

export const units = (count: number) => `calc(${count} * var(--u))`;

/** The calendar on the wall, and the card with the question beside it or above it. */
export function Table({ env, panels, rows, page, children, isTray }: TableProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(ref);
  const room = useMemo(() => (width > 0 ? planRoom({ width: width - 8, height: height - 8 }, panels, rows, env.scale) : null), [width, height, panels, rows, env.scale]);
  return (
    <div ref={ref} className="cal-table" data-direction={room?.panel.direction} data-tray={isTray || undefined} style={{ '--z1-speed': env.speed, '--u': `${room?.unit ?? 1}px` } as CSSProperties}>
      <Paints />
      {room && (
        <>
          <div className="cal-panel" data-direction={room.panel.direction} style={{ width: units(room.panel.width), height: units(room.panel.height) }}>{children(room.panel.direction)}</div>
          {page(room)}
        </>
      )}
    </div>
  );
}
