import type { ReactNode, CSSProperties } from 'react';
import type { Expression, Resource } from '@zero1/core';
import { CharacterView, FitText, Picture } from '@zero1/engine-sdk';
import type { Box } from './layout.ts';
import { NO_BREAK } from './money.ts';
import './stall.css';

export const placeAt = ({ x, y, width, height }: Box): CSSProperties => ({ left: x, top: y, width, height });

/** A price on a string. The letters of a pound are small, so that the number stays large. */
function Tag({ price }: { price: string }) {
  const [number, letters] = /[Lل]/.test(price) ? price.split(NO_BREAK) : [price];
  const digits = number.length + 1.5 + (letters ? 1.8 : 0);
  return (
    <span className="shop-tag" style={{ '--digits': digits } as CSSProperties}><i /><b>{number}{letters && <small>{NO_BREAK}{letters}</small>}</b></span>
  );
}

/** Something to buy, with its price. */
export function Good({ resource, price, className }: { resource: Resource | undefined; price: string; className?: string }) {
  return (
    <span className={className ? `shop-good ${className}` : 'shop-good'}>
      <Picture resource={resource} alt="" />
      <Tag price={price} />
    </span>
  );
}

/** A roof of stripes on two posts. It stretches with the stall. */
function Awning({ width, height }: { width: number; height: number }) {
  const count = Math.max(5, Math.round((width / height) * 1.6)) | 1;
  const wide = width / count;
  const drop = height * 0.72;
  const flap = (i: number) => {
    // The upper edge is a little narrower: the roof leans towards us.
    const lean = (x: number) => width / 2 + (x - width / 2) * 0.93;
    const [a, b] = [i * wide, (i + 1) * wide];
    return `M${lean(a)} 0H${lean(b)}L${b} ${drop}A${wide / 2} ${height - drop} 0 0 1 ${a} ${drop}Z`;
  };
  return (
    <svg className="shop-awning" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
      <defs>
        <linearGradient id="shop-awning-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="0.4" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.72" stopColor="#7a1f4e" stopOpacity="0.16" />
          <stop offset="0.73" stopColor="#7a1f4e" stopOpacity="0" />
          <stop offset="1" stopColor="#7a1f4e" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      {Array.from({ length: count }, (_, i) => <path key={i} d={flap(i)} fill={i % 2 ? '#fff6ea' : '#ff6b6b'} />)}
      {Array.from({ length: count }, (_, i) => <path key={i} d={flap(i)} fill="url(#shop-awning-shade)" />)}
      <rect x={width * 0.05} y={height * 0.07} width={width * 0.28} height={height * 0.07} rx={height * 0.035} fill="#fff" opacity="0.7" />
    </svg>
  );
}

export interface StallProps {
  box: Box;
  /** The friend behind the counter. */
  friend: string;
  expression: Expression;
  /** Written on the front of the counter. */
  sign: string;
  /** What lies on the counter. */
  children: ReactNode;
}

/** A small shop with a striped roof. The friend stands behind the counter. */
export function Stall({ box, friend, expression, sign, children }: StallProps) {
  const roof = Math.round(Math.min(box.height * 0.2, box.width * 0.24, 110));
  return (
    <section className="shop-stall" data-tall={box.height > box.width * 1.35 || undefined} data-low={box.height < box.width * 0.5 || undefined} style={{ ...placeAt(box), '--roof': `${roof}px`, '--stall-w': `${box.width}px`, '--stall-h': `${box.height}px` } as CSSProperties}>
      <span className="shop-wall" aria-hidden />
      <span className="shop-inside">
        <span className="shop-things">{children}</span>
        <CharacterView id={friend} expression={expression} className="shop-friend" />
      </span>
      <span className="shop-board"><FitText>{sign}</FitText></span>
      <Awning width={box.width} height={roof} />
    </section>
  );
}
