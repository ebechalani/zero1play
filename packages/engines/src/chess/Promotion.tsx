import { useEffect, useRef } from 'react';
import { Drawing } from '@zero1/art';
import { usePress } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { letterOf, sideOf } from './board.ts';
import { PIECES } from './drawings.ts';
import type { ChessMove } from './rules.ts';
import { S, TITLES } from './strings.ts';

/** Milliseconds within which a click still belongs to the tap that opened the choice, or to a second one by mistake. */
const ECHO = 450;

/** A pawn has come to the other side: four pieces to choose from. */
export function Promotion({ moves, cell, onChoose, onCancel }: { moves: readonly ChessMove[]; cell: string; onChoose(move: ChessMove): void; onCancel(): void }) {
  const t = useT();
  const first = useRef<HTMLButtonElement>(null);
  const openedAt = useRef(Infinity);
  useEffect(() => {
    openedAt.current = performance.now();
    first.current?.focus({ preventScroll: true });
  }, []);
  const isMeant = () => performance.now() - openedAt.current > ECHO;
  const press = usePress<HTMLButtonElement>((button) => isMeant() && onChoose(moves[Number(button.dataset.choice)]!));
  const cancel = usePress<HTMLDivElement>(() => isMeant() && onCancel());
  return (
    <>
      <div className="ch-veil" {...cancel} />
      <div className="ch-become" role="dialog" aria-label={t(S.become)}>
        {moves.map((move, i) => (
          <button key={move.becomes} ref={i === 0 ? first : undefined} type="button" data-choice={i} aria-label={t(TITLES[move.becomes!])} {...press}>
            <Drawing svg={PIECES[letterOf(move.becomes!, sideOf(cell))]!} />
          </button>
        ))}
      </div>
    </>
  );
}
