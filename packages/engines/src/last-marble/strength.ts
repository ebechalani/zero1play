// How well the friend plays.
import { FRIENDS, type Strength } from '../kit/match/search.ts';
import type { LastMarbleRound } from './logic.ts';

const STRENGTHS: Record<LastMarbleRound['friend'], Strength> = {
  careless: FRIENDS.careless,
  attentive: FRIENDS.attentive,
  // Three long rows can be emptied in many ways, and it follows all of them to the end.
  strong: { ...FRIENDS.strong, positions: 60_000, variety: 0 },
};
export const strengthOf = (friend: LastMarbleRound['friend']) => STRENGTHS[friend];
