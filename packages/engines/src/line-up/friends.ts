// How well the friend plays, for both games.
import { FRIENDS, growing, type Strength } from '../kit/match/search.ts';
import type { Shape } from './board.ts';
import type { LineUpRound } from './logic.ts';

const STRENGTHS: Record<LineUpRound['mode'], Record<LineUpRound['friend'], Strength>> = {
  // Nine moves are the whole match, so the strong friend plays perfectly.
  three: { careless: FRIENDS.careless, attentive: { ...FRIENDS.attentive, overlooks: 0.35 }, strong: { ...FRIENDS.strong, variety: 0 } },
  four: { careless: FRIENDS.careless, attentive: { ...FRIENDS.attentive, depth: 3, overlooks: 0.25 }, strong: FRIENDS.strong },
};

export const strengthOf = ({ mode, friend }: LineUpRound, roundIndex: number, roundCount: number) => growing(STRENGTHS[mode][friend], roundIndex, roundCount);
export const shapeOf = ({ mode, cols, rows }: LineUpRound): Shape => ({ cols, rows, need: mode === 'three' ? 3 : 4, falls: mode === 'four' });
