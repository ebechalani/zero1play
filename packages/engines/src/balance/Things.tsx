// What stands and moves on the floor: bridges, numbers, flags, the gate and what opens it, and the footprints.
import type { CSSProperties, Ref } from 'react';
import { useLocale } from '@zero1/i18n';
import type { Board, Point, Wall } from './board.ts';
import { Flag, Print } from './drawings.tsx';
import { seen, seenWay, type View } from './layout.ts';

/** Puts something at a point of the board. All sizes are shares of a place. */
export const at = (view: View, point: Point, more: Record<string, string | number> = {}) => {
  const { x, y } = seen(view, point);
  return { '--x': x, '--y': y, ...more } as CSSProperties;
};

interface ThingsProps {
  board: Board;
  view: View;
  row: readonly number[];
  spots: readonly number[];
  found: number;
  /** The flag from which the ball goes on. */
  flag: number | null;
  isOpen: boolean;
  bridges: Ref<HTMLDivElement>;
  numbers: Ref<HTMLDivElement>;
  /** The next part of the way, from place to place. */
  way: readonly Point[];
}

export function Things({ board, view, row, spots, found, flag, isOpen, bridges, numbers, way }: ThingsProps) {
  const { n } = useLocale();
  return (
    <>
      <div ref={bridges}>
        {board.waters.map((water) => (
          <i key={`${water.x},${water.y}`} className="bl-bridge" data-cross={(water.along === 'y') !== view.turned ? 'x' : 'y'} style={at(view, water)} />
        ))}
      </div>
      {board.opener && (
        <i className="bl-opener" data-pressed={isOpen || undefined} style={at(view, board.opener)}>
          <b />
        </i>
      )}
      <Footprints way={way} view={view} />
      <div ref={numbers}>
        {row.map((value, i) => (
          <i key={value} className="bl-number" data-found={i < found || undefined} data-long={value > 99 ? 3 : value > 9 ? 2 : undefined} style={at(view, board.spots[spots[i]!]!)}>
            <b>{n(value)}</b>
          </i>
        ))}
      </div>
      {board.flags.map((point, i) => (
        <i key={`${point.x},${point.y}`} className="bl-flag" data-up={flag === i || undefined} style={at(view, point)}>
          <Flag />
        </i>
      ))}
    </>
  );
}

/** Small shoes on the next part of the way, and a glow where they lead: the friend says "Look for the glow!". */
function Footprints({ way, view }: { way: readonly Point[]; view: View }) {
  if (way.length === 0) return null;
  const end = way.at(-1)!;
  const prints = way.slice(1).flatMap((to, i) => {
    const from = way[i]!;
    const step = { x: to.x - from.x, y: to.y - from.y };
    const { x, y } = seenWay(view, step);
    return [0.3, 0.8].map((share, foot) => (
      <i
        key={`${from.x},${from.y},${to.x},${to.y},${foot}`}
        className="bl-print"
        style={at(view, { x: from.x + step.x * share, y: from.y + step.y * share }, { '--turn': `${Math.atan2(x, -y)}rad`, '--side': foot ? 1 : -1, '--i': i * 2 + foot })}
      >
        <Print />
      </i>
    ));
  });
  return (
    <>
      <i key={`${end.x},${end.y}`} className="bl-glow" style={at(view, end)} />
      {prints}
    </>
  );
}

/** A striped bar between two posts. It slides into one of them when the way is free. */
export function Gate({ gate, view, isOpen }: { gate: Wall; view: View; isOpen: boolean }) {
  const [a, b] = [seen(view, gate.from), seen(view, gate.to)];
  const middle = { '--x': (a.x + b.x) / 2, '--y': (a.y + b.y) / 2 } as CSSProperties;
  return (
    <i className="bl-gate" data-open={isOpen || undefined} data-lies={a.y === b.y ? 'x' : 'y'} style={middle}>
      <i className="bl-gate-bar" />
      <b />
      <b />
    </i>
  );
}
