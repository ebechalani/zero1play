// The board that everything lies on: vinyl for signs, a play mat for ways.
import type { CSSProperties, ReactNode, Ref } from 'react';
import type { ToyColor } from '@zero1/ui';
import type { Frame } from './room.ts';

export type Mat = 'board' | 'meadow' | 'water' | 'space';

interface BoardProps {
  frame: Frame;
  mat: Mat;
  paint: ToyColor;
  drawing?: Ref<SVGSVGElement>;
  /** Makes room for a present beside the finished sign. */
  isAside?: boolean;
  /** SVG, in units of the sign. */
  children: ReactNode;
  /** HTML on top of it. Inside, `--unit` says how many pixels one unit has. */
  over?: ReactNode;
}

export function Board({ frame: { view, unit, size }, mat, paint, drawing, isAside, children, over }: BoardProps) {
  return (
    <div className="tr-board z1-paint" data-mat={mat} data-paint={paint} data-aside={isAside || undefined} data-wide={size.width > size.height * 1.1 || undefined} style={{ width: size.width, height: size.height, '--unit': unit } as CSSProperties}>
      <div className="tr-sheet">
        <svg ref={drawing} className="tr-drawing" viewBox={`${view.left} ${view.top} ${view.width} ${view.height}`} aria-hidden="true">
          {children}
        </svg>
      </div>
      {over && <div className="tr-over" style={{ left: -view.left * unit, top: -view.top * unit }}>{over}</div>}
    </div>
  );
}
