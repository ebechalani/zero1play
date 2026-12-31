// The ready-made questions. Only the stage and the worksheet load them; a round holds a level and a number.
// In each language: the question with its answers, the right one first, and one sentence more to wonder about.
import type { Difficulty, Lang } from '@zero1/core';
import type { Topic } from '../plan.ts';
import { FIRST } from './first.ts';
import { SECOND } from './second.ts';
import { THIRD } from './third.ts';

export type WorldQuestion = {
  topic: Topic;
  /** A picture of the library that belongs to the question and does not tell the answer. */
  picture?: string;
  /** Pictures of the answers, in their order. */
  answers?: readonly string[];
} & Record<Lang, readonly [line: string, fact: string]>;

export const WORLD: Record<Difficulty, readonly WorldQuestion[]> = { 1: FIRST, 2: SECOND, 3: THIRD };
