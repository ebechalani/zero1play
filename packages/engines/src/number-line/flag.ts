import type { CSSProperties } from 'react';
import { FLAG } from './shape.ts';

/** Its foot stands on a place of the ruler. */
export const flagStyle = (height: number, x: number, top: number): CSSProperties => ({ height, width: (height * FLAG.width) / FLAG.height, transform: `translate(${x - (height * FLAG.foot) / FLAG.height}px, ${top - height}px)`, '--foot': `${(FLAG.foot / FLAG.width) * 100}%` }) as CSSProperties;
/** There is no room for the cloth on the right. */
export const turns = (x: number, height: number, width: number) => x + (height * (FLAG.width - FLAG.foot)) / FLAG.height > width + 4;
