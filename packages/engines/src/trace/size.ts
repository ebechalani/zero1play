// How thick the strokes are, and how exact a finger has to be, in units of a sign that is a hundred high.
import type { Difficulty } from '@zero1/core';
import type { Sign } from './sign.ts';

/** The first way is as wide as a road. */
const WIDTHS: Record<Difficulty, number> = { 1: 27, 2: 20, 3: 13 };
const TOLERANCES: Record<Difficulty, number> = { 1: 20, 2: 14, 3: 11 };

export const widthOf = ({ weight }: Sign, level: Difficulty) => WIDTHS[level] * weight;
export const toleranceOf = ({ weight }: Sign, level: Difficulty) => TOLERANCES[level] * (0.35 + 0.65 * weight);
