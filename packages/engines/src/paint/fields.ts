// What can be coloured in a picture, and with what.
import type { ColorId } from './palette.ts';
import type { Part, Picture } from './pictures/pen.ts';

export const PATTERNS = ['plain', 'dots', 'stripes', 'hearts'] as const;
export type Pattern = (typeof PATTERNS)[number];
/** What a field was coloured with. */
export interface Paint {
  color: ColorId;
  pattern: Pattern;
}

export const fieldsOf = ({ parts }: Picture): Part[] => parts.filter(({ kind }) => kind === 'field');
/** How the picture could look: for the teacher's copy, and for small pictures of it. */
export const exampleOf = (picture: Picture): Map<number, Paint> => new Map(fieldsOf(picture).map(({ color }, i) => [i, { color, pattern: 'plain' }]));
