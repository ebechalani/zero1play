import type { SortingRound } from './logic.ts';

type Round = Pick<SortingRound, 'baskets' | 'pieces'>;

/**
 * The baskets into which a piece may still go. The first hint leaves two of them, so there is
 * something to think about, or a single one when there were only two. The second hint leaves
 * the right one alone.
 */
export function basketsFor({ baskets, pieces }: Round, pieceId: string, hint: number): string[] {
  const all = baskets.map(({ id }) => id);
  if (hint === 0) return all;
  const at = pieces.findIndex(({ id }) => id === pieceId);
  const own = pieces[at].basketId;
  if (hint > 1 || all.length === 2) return [own];
  // Sometimes the basket before it and sometimes the one after it, or the pattern would be the answer.
  const other = all[(all.indexOf(own) + (at % 2 === 0 ? 1 : all.length - 1)) % all.length];
  return all.filter((id) => id === own || id === other);
}
