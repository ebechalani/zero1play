import type { DragRound } from './logic.ts';

/**
 * A picture that fits nowhere may be tried twice. Then it steps aside, or a child would try all
 * the places one after the other. Hints are about the others, so it steps aside at once.
 * `missed` holds the piece of every miss.
 */
export const isAside = ({ id, targetId }: DragRound['pieces'][number], hint: number, missed: readonly string[]) =>
  targetId === null && (hint > 0 || missed.filter((piece) => piece === id).length > 1);

interface Help {
  /** The piece that a hint is about. Undefined without a hint, and when everything is done. */
  pieceId: string | undefined;
  /** Where a piece may still go. */
  placesFor(pieceId: string): string[];
}

/**
 * What hints narrow down. The first one leaves a single piece and two places, so there is
 * still something to think about. The second one leaves the right place alone.
 * `inMind` is the piece that was touched last: that is where a child got stuck.
 */
export function helpWith({ pieces, targets }: DragRound, found: readonly string[], hint: number, inMind: string | null): Help {
  const waiting = pieces.filter(({ id, targetId }) => targetId !== null && !found.includes(id));
  const open = targets.map(({ id }) => id).filter((id) => waiting.some(({ targetId }) => targetId === id));
  return {
    pieceId: hint > 0 ? (waiting.find(({ id }) => id === inMind) ?? waiting[0])?.id : undefined,
    placesFor(pieceId) {
      if (hint === 0) return open;
      const at = waiting.findIndex(({ id }) => id === pieceId);
      if (at < 0) return [];
      const own = waiting[at].targetId!;
      if (hint > 1) return [own];
      // Sometimes the place before and sometimes the one after it, or the pattern would be the answer.
      const step = at % 2 === 0 ? 1 : open.length - 1;
      return [...new Set([own, open[(open.indexOf(own) + step) % open.length]])];
    },
  };
}
