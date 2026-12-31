import type { Ref } from 'react';
import type { PieceState } from '@zero1/engine-sdk';

export interface BeadProps {
  ref: Ref<HTMLButtonElement>;
  x: number;
  y: number;
  /** What is written on it. Empty when only the glow leads the way. */
  text: string;
  label: string;
  /** `open`: not joined yet. `last`: here the line goes on. */
  place: 'open' | 'last' | 'joined';
  state: PieceState;
  glowing: boolean;
  /** Tab reaches one dot, and the arrows lead to the others. */
  reachable: boolean;
  onChoose(): void;
  onFocus(): void;
}

/** These Arabic letters hang below the line, and would touch the edge of the dot. */
const DEEP = /^[جحخعغصضسشقنلمويرز]$/;

/** One dot. Fingers belong to the board, which finds the nearest one; keys and screen readers press the button. */
export function Bead({ ref, x, y, text, label, place, state, glowing, reachable, onChoose, onFocus }: BeadProps) {
  return (
    <button
      ref={ref}
      type="button"
      className="dt-bead"
      style={{ left: x, top: y }}
      data-place={place}
      data-state={state}
      data-glowing={glowing || undefined}
      data-plain={text === '' || undefined}
      aria-label={label}
      tabIndex={reachable ? 0 : -1}
      onFocus={onFocus}
      onClick={({ detail }) => detail === 0 && onChoose()}
    >
      {glowing && <i className="dt-halo" />}
      <span className="dt-pearl">
        <b data-deep={DEEP.test(text) || undefined}>{text}</b>
      </span>
    </button>
  );
}
