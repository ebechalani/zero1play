import type { Activity, Difficulty, SavedSession } from './schema/index.ts';

/** What the player counted when an activity ends. Stars, progress and rewards are calculated from it. */
export interface PlayResult {
  activity: Activity;
  difficulty: Difficulty;
  startedAt: string;
  durationMs: number;
  completed: boolean;
  /** Rounds that were solved. */
  rounds: number;
  firstTry: number;
  questions: number;
  mistakes: number;
  hints: number;
  /** Resources the child found hard. */
  missed: string[];
}

/** The state to continue from. The app adds whose it is. */
export type SessionSnapshot = Omit<SavedSession, 'id' | 'profileId' | 'updatedAt'>;
