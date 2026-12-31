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
  /** What appears beside the finished sign, which makes room for it. It waits there from the beginning, so that slow computers have it ready. */
  reward?: ReactNode;
  isDone: boolean;
  /** SVG, in units of the sign. */
  children: ReactNode;
  /** HTML on top of it. Inside, `--unit` says how many pixels one unit has. */
  over?: ReactNode;
  /** SVG above everything else: the hand that shows the way. */
  above?: ReactNode;
}

export function Board({ frame: { view, unit, size }, mat, paint, drawing, reward, isDone, children, over, above }: BoardProps) {
  const viewBox = `${view.left} ${view.top} ${view.width} ${view.height}`;
  return (
    <div className="tr-board z1-paint" data-mat={mat} data-paint={paint} data-aside={(isDone && Boolean(reward)) || undefined} data-wide={size.width > size.height * 1.1 || undefined} style={{ width: size.width, height: size.height, '--unit': unit } as CSSProperties}>
      <div className="tr-sheet">
        <svg ref={drawing} className="tr-drawing" viewBox={viewBox} aria-hidden="true">
          {children}
        </svg>
      </div>
      {over && <div className="tr-over" style={{ left: -view.left * unit, top: -view.top * unit }}>{over}</div>}
      {above && <svg className="tr-above" viewBox={viewBox} aria-hidden="true">{above}</svg>}
      {reward}
    </div>
  );
}
