import { useState } from 'react';
import type { StageApi, StageEnv } from '../types.ts';
import type { PieceState } from './Tile.tsx';
import { useMarks } from './useMarks.ts';

export interface ChoicesOptions {
  env: Pick<StageEnv, 'hint' | 'reveal' | 'paused' | 'speed'>;
  api: Pick<StageApi, 'attempt' | 'complete' | 'sparkle'>;
  /** Ids of everything there is to choose from. */
  ids: readonly string[];
  answerId: string;
  /** Which question this is, unique within the round. */
  question?: string;
  /** The resource being learned. */
  resourceId?: string;
  /** What happens after the right answer. Without it the round is complete. */
  onRight?(): void;
}

export interface Choices {
  /** What a piece shows: `<PictureTile state={choices.stateOf(id)} … />`. */
  stateOf(id: string): PieceState;
  /** The child chose this one: `onPress={(tile) => choices.choose(id, tile)}`. */
  choose(id: string, tile: HTMLElement): void;
  isSolved: boolean;
}

/**
 * "Which one is it?" Reports every answer, lets wrong pieces shake their head and
 * stars fly over the right one. The first hint lets two pieces glow, so there is
 * still something to think about. The second one leaves only the answer.
 */
export function useChoices({ env, api, ids, answerId, question = answerId, resourceId, onRight }: ChoicesOptions): Choices {
  const marks = useMarks(env.speed);
  /** Wrong pieces that were chosen, and how many hints there were at that time. */
  const [tried, setTried] = useState<Readonly<Record<string, number>>>({});
  const [isSolved, setSolved] = useState(false);
  const isOver = isSolved || env.reveal;
  // The other one that glows was not tried before the hint, and stops when it was tried since.
  // With only two pieces both would glow, and that is no hint.
  const wrong = ids.filter((id) => id !== answerId);
  const candidate = wrong.length > 1 ? wrong.find((id) => tried[id] !== 0) : undefined;
  const decoy = candidate !== undefined && candidate in tried ? undefined : candidate;

  return {
    isSolved,
    stateOf(id) {
      if (isOver) return id === answerId ? 'correct' : 'disabled';
      const mark = marks.of(id);
      if (mark !== 'idle' || env.hint === 0) return mark;
      return id === answerId || (env.hint === 1 && id === decoy) ? 'hint' : 'idle';
    },
    choose(id, tile) {
      if (isOver || env.paused) return;
      const correct = id === answerId;
      api.attempt({ question, correct, resourceId });
      if (!correct) {
        setTried({ [id]: env.hint, ...tried });
        return marks.flash(id, 'retry');
      }
      setSolved(true);
      api.sparkle(tile);
      if (onRight) onRight();
      else api.complete();
    },
  };
}
