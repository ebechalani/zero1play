import { useContext, useLayoutEffect, useRef } from 'react';
import { cx, type ToyColor } from '@zero1/ui';
import { AreaContext } from '../drag/DragArea.tsx';
import { createRopes } from './ropes.ts';
import './connect.css';

export interface RopeLink {
  /** Two things around the layer: ids of drag pieces and drop targets, or of anything with `data-anchor={id}`. */
  from: string;
  to: string;
  /** Every rope gets its own colour when this is missing, so that crossing ropes can be followed. */
  paint?: ToyColor;
  /** Only dots that point the way, for a hint. */
  hint?: boolean;
}

export interface ConnectorLayerProps {
  links: readonly RopeLink[];
  /** `rope` hangs softly and has colours. `pencil` is a thin dark line for worksheets. */
  look?: 'rope' | 'pencil';
  className?: string;
}

const PAINTS: ToyColor[] = ['blue', 'coral', 'leaf', 'purple', 'orange', 'turquoise', 'pink', 'yellow'];

/** The strands of a rope, from its shadow to the light on it, and the plugs at its ends. */
const Strands = () => (
  <>
    <path className="z1-rope-shadow" />
    <path className="z1-rope-edge" pathLength={1} />
    <path className="z1-rope-core" pathLength={1} />
    <path className="z1-rope-braid" />
    <circle className="z1-rope-plug" />
    <circle className="z1-rope-plug" />
  </>
);

/**
 * Draws ropes between pairs of things and keeps them tied when something moves. It
 * covers the element around it, which must be positioned. Inside a `DragArea` with
 * `carry="rope"` it also draws the rope in the hand of the child.
 */
export function ConnectorLayer({ links, look = 'rope', className }: ConnectorLayerProps) {
  const svg = useRef<SVGSVGElement>(null);
  const ropes = useRef<ReturnType<typeof createRopes>>(null);
  const drag = useContext(AreaContext)?.drag;

  useLayoutEffect(() => {
    const drawn = createRopes(svg.current!);
    ropes.current = drawn;
    const letGo = drag?.onPull(drawn.pull);
    return () => {
      letGo?.();
      drawn.stop();
    };
  }, [drag]);
  // Whatever renders this layer again may have moved the things it connects.
  useLayoutEffect(() => ropes.current?.follow());

  return (
    <svg ref={svg} className={cx('z1-ropes', className)} data-look={look} aria-hidden>
      {links.map(({ from, to, paint, hint }, i) => (
        <g key={`${from} ${to}`} className="z1-paint z1-rope" data-from={from} data-to={to} data-paint={paint ?? PAINTS[i % PAINTS.length]} data-hint={hint || undefined}>
          <Strands />
        </g>
      ))}
      <g className="z1-paint z1-rope" data-loose data-paint={PAINTS[links.length % PAINTS.length]}>
        <Strands />
      </g>
    </svg>
  );
}
