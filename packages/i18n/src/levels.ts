import type { Difficulty } from '@zero1/core';
import { defineStrings, type Phrase } from './strings.ts';

const S = defineStrings('levels', {
  easy: { en: 'Easy', fr: 'Facile', ar: 'سهل' },
  medium: { en: 'Medium', fr: 'Moyen', ar: 'متوسط' },
  hard: { en: 'Hard', fr: 'Difficile', ar: 'صعب' },
});

/** What a grown-up calls the three levels. */
export const LEVEL_NAMES: Record<Difficulty, Phrase> = { 1: S.easy, 2: S.medium, 3: S.hard };
export const LEVELS: readonly Difficulty[] = [1, 2, 3];
