import type { Side } from '../kit/match/rules.ts';
import type { Board } from './board.ts';

export interface Shine {
  /** Places in a line. */
  line: readonly number[];
  /** `mill`: closed. `almost`: one piece is missing. `way`: the chosen piece can go there. `tip`: a good idea, from the first to the last. */
  kind: 'mill' | 'almost' | 'way' | 'tip';
  side?: Side;
}

/** Light on the lines of the board. `rim` is the wood around the places, in units. */
export function Lines({ board, rim, shines }: { board: Board; rim: number; shines: readonly Shine[] }) {
  const side = board.span + 2 * rim;
  return (
    <svg className="ml-lines" viewBox={`${-rim} ${-rim} ${side} ${side}`} aria-hidden="true">
      {shines.map(({ line, kind, side }) => {
        const [one, two] = [board.places[line[0]!]!, board.places[line.at(-1)!]!];
        const d = `M${one.x} ${one.y}L${two.x} ${two.y}`;
        return (
          <g key={`${kind} ${line.join()}`} data-kind={kind} data-side={side}>
            <path d={d} />
            <path d={d} />
          </g>
        );
      })}
    </svg>
  );
}
