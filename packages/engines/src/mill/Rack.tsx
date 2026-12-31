import type { CSSProperties } from 'react';
import { useLocale } from '@zero1/i18n';
import { Piece } from '../kit/match/Piece.tsx';
import { other, type Side } from '../kit/match/rules.ts';
import type { Board } from './board.ts';
import type { MillState } from './rules.ts';
import { S } from './strings.ts';

/** So many pieces a side has taken. */
export const takenBy = (side: Side, { men }: Board, { cells, hand }: MillState) => men - hand[other(side)] - [...cells].filter((cell) => cell === String(other(side))).length;

export interface RackProps {
  side: Side;
  board: Board;
  state: MillState;
  name: string;
  /** The next piece can be put now. */
  isNext: boolean;
}

/**
 * Hollows beside the board. At first the pieces of a side wait here. Those it takes come here, too, from
 * the other end: there is always room, because nobody takes more pieces than it has put.
 */
export function Rack({ side, board, state, name, isNext }: RackProps) {
  const { t, n } = useLocale();
  const [waits, taken] = [state.hand[side], takenBy(side, board, state)];
  return (
    <span className="ml-rack" data-side={side} data-few={board.men <= 6 || undefined} style={{ '--cols': board.men === 9 ? 5 : 3 } as CSSProperties} role="img" aria-label={t(S.waiting, { name, n: n(waits), taken: n(taken) })}>
      {Array.from({ length: board.men }, (_, i) => {
        const holds = i < waits ? side : i >= board.men - taken ? other(side) : null;
        const goes = isNext && i === waits - 1;
        return (
          <span key={i} className="ml-slot" data-slot={`${side} ${i}`}>
            {holds !== null && (
              <span key={holds} className="ml-waits" data-taken={holds !== side || undefined} data-next={goes || undefined}>
                <Piece side={holds} look={goes ? 'movable' : 'idle'} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
