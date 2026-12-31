// How well the friend plays.
import { FRIENDS, growing, type Strength } from '../kit/match/search.ts';
import type { GameRound } from './logic.ts';

const STRENGTHS: Record<GameRound['friend'], Strength> = {
  careless: { ...FRIENDS.careless, overlooks: 0.75, variety: 25 },
  attentive: { ...FRIENDS.attentive, depth: 4, overlooks: 0.22, variety: 10 },
  strong: { ...FRIENDS.strong, positions: 14_000, variety: 4 },
};
export const strengthOf = ({ friend }: Pick<GameRound, 'friend'>, roundIndex: number, roundCount: number) => growing(STRENGTHS[friend], roundIndex, roundCount);
