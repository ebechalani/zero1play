// Things with the same shadow: whatever covers a shadow is right.
import type { DragRound } from './logic.ts';

/** This piece belongs to this target from now on, and the one that was meant for it takes over the place of this one, or has none. */
export function exchange(round: DragRound, pieceId: string, targetId: string): DragRound {
  const free = round.pieces.find(({ id }) => id === pieceId)!.targetId;
  return { ...round, pieces: round.pieces.map((piece) => (piece.id === pieceId ? { ...piece, targetId } : piece.targetId === targetId ? { ...piece, targetId: free } : piece)) };
}
