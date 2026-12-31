import type { ReactNode } from 'react';
import type { Expression } from '@zero1/core';
import { CharacterView, type StageEnv } from '@zero1/engine-sdk';
import { Piece } from './Piece.tsx';
import type { Side } from './rules.ts';
import type { TableMatch } from './useMatch.ts';

/** The friend is glad about every match: it cheers for the child, and never gloats. */
function moodOf({ ending, isThinking }: TableMatch): Expression {
  if (ending) return ending.result === 'won' ? 'celebrating' : 'happy';
  return isThinking ? 'thinking' : 'idle';
}

export interface SeatProps {
  side: Side;
  match: TableMatch;
  env: StageEnv;
  sign?: ReactNode;
  extra?: ReactNode;
}

/** The name plate of one player. It shines while it is their turn. */
export function Seat({ side, match, env, sign, extra }: SeatProps) {
  const { turn, child, partner, ending, names, nudge, isThinking } = match;
  const isFriend = side !== child && partner === 'friend';
  const hasWon = ending?.outcome === side;
  const mark = sign ?? <Piece side={side} />;
  return (
    <div className="mt-seat" data-side={side} data-turn={turn === side || undefined} data-won={hasWon || undefined} aria-current={turn === side || undefined}>
      {/* Touching the board while the friend thinks lets it hop: "one moment!" */}
      <span key={isFriend ? nudge : 0} className="mt-figure" data-hop={(isFriend && nudge > 0) || undefined}>
        {isFriend ? <CharacterView id={env.friend} expression={moodOf(match)} look={side === child ? undefined : [-0.7, 0.4]} still={env.reducedMotion} className="mt-friend" /> : <span className="mt-sign">{mark}</span>}
        {isFriend && isThinking && (
          <span className="mt-thought" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        )}
      </span>
      <span className="mt-who">
        {isFriend && <span className="mt-badge">{mark}</span>}
        <span className="mt-name">{names[side]}</span>
      </span>
      {extra && <span className="mt-extra">{extra}</span>}
    </div>
  );
}
