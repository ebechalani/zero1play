import { type CSSProperties } from 'react';
import { usePress } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { Piece, PlaceMark } from '../kit/match/Piece.tsx';
import { gridPlaces, usePlaces } from '../kit/match/places.ts';
import type { Side } from '../kit/match/rules.ts';
import { EMPTY } from './board.ts';
import { refuse, type BoardProps } from './boards.ts';
import { S } from './strings.ts';

const PLACES = gridPlaces(3, 3);
const MIDDLE = 4;

/** Nine hollows in a tray. */
export function ThreeBoard({ match, rules, size, isHeld, placeName, api }: BoardProps) {
  const t = useT();
  const places = usePlaces(PLACES, MIDDLE);
  const { state, names, moves, tip, last, outcome, turn } = match;
  const winning = outcome !== null ? rules.winning(state) : [];
  const press = usePress<HTMLButtonElement>((button) => {
    const cell = Number(button.dataset.place);
    if (!match.play(cell) && state.cells[cell] !== EMPTY) refuse(button.firstElementChild!, api);
  });
  return (
    <div className="lu-tray" role="group" aria-label={t(S.board)} style={{ '--c': `${size.width / 3.3}px` } as CSSProperties} data-open={moves.length > 0 || undefined} data-held={isHeld || undefined} data-invite={(match.count === 0 && moves.length > 0 && tip === null) || undefined}>
      {PLACES.map((_, cell) => {
        const held = state.cells[cell]!;
        const side = held === EMPTY ? null : (Number(held) as Side);
        const order = winning.indexOf(cell);
        return (
          <button key={cell} type="button" className="lu-hollow" aria-label={t(S.holds, { place: placeName(cell), what: side === null ? t(S.empty) : names[side] })} style={{ '--i': cell } as CSSProperties} {...press} {...places.of(cell)}>
            <span className="lu-place">
              {tip === cell && <PlaceMark kind="tip" />}
              {side !== null ? (
                <span className="lu-drop">
                  <Piece side={side} look={order >= 0 ? 'winning' : last === cell ? 'last' : 'idle'} order={order} />
                </span>
              ) : (
                turn !== null && moves.length > 0 && <Piece side={turn} ghost className={tip === cell ? 'lu-tip' : 'lu-ghost'} />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
