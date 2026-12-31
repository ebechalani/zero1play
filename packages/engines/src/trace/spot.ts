// Places in units of a sign. The style sheet turns them into a `transform`, so that nothing has to
// be computed again when the stage changes its size.
import type { CSSProperties } from 'react';
import type { Point } from './track.ts';

export const spot = ({ x, y }: Point) => ({ '--x': x, '--y': y }) as CSSProperties;

export function placeAt({ style }: HTMLElement | SVGElement, { x, y }: Point) {
  style.setProperty('--x', x.toFixed(2));
  style.setProperty('--y', y.toFixed(2));
}
