/**
 * ZERO and ONE as still pictures. Plain strings without React, so the content build
 * can save them as library pictures: 512 by 640, transparent, one per expression.
 */
import type { Expression } from '@zero1/core';
import { Art } from '../kit.ts';
import type { Who } from './parts.ts';
import { CANVAS, figure, type FigureOptions, type Joint, type Part } from './poses.ts';

const n = (value: number) => String(Math.round(value * 100) / 100);

function transform({ x, y, r = 0, sx = 1, sy = 1 }: Joint): string {
  const move = x || y ? `translate(${n(x)} ${n(y)})` : '';
  const turn = r ? `rotate(${n(r)})` : '';
  const size = sx !== 1 || sy !== 1 ? `scale(${n(sx)} ${n(sy)})` : '';
  return [move, turn, size].filter(Boolean).join(' ');
}

function place(a: Art, part: Part): void {
  const content = () => {
    part.draw?.(a);
    part.parts?.forEach((child) => place(a, child));
  };
  const move = transform(part.at);
  if (move) a.group(move, content);
  else content();
}

/** A complete standalone SVG of one pose. */
export function mascotSvg(who: Who, expression: Expression = 'idle', options: FigureOptions = {}): string {
  const a = new Art(`${who}-${expression}${options.flip ? '-flip' : ''}`, CANVAS.width, CANVAS.height);
  place(a, figure(who, expression, options));
  return a.toSvg();
}
