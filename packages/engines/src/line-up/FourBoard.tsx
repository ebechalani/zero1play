import { useId, useRef, useState, type CSSProperties, type PointerEvent, type SyntheticEvent } from 'react';
import { usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Piece } from '../kit/match/Piece.tsx';
import { gridPlaces, usePlaces } from '../kit/match/places.ts';
import type { Side } from '../kit/match/rules.ts';
import { EMPTY, type Shape } from './board.ts';
import { ECHO, fallTime, refuse, type BoardProps } from './boards.ts';
import { S } from './strings.ts';

/** In columns: the posts at the sides, the room above in which the next piece hangs, the frame, and the foot. */
const POST = 0.42;
const SKY = 0.98;
const RIM = 0.12;
const FOOT = 0.42;
/** Half of a hole. */
const HOLE = 0.41;

const heightOf = (rows: number) => SKY + RIM + rows + RIM + FOOT;
export const fourAspect = ({ cols, rows }: Shape) => (cols + 2 * POST) / heightOf(rows);

/** A stand with holes. A piece hangs above it and falls down behind the front. */
export function FourBoard({ match, rules, shape: { cols, rows }, size, isHeld, placeName, api }: BoardProps) {
  const { t, listOf } = useLocale();
  const { state, names, moves, tip, last, turn, count } = match;
  const places = usePlaces(gridPlaces(cols, 1), Math.floor(cols / 2));
  const [aim, setAim] = useState(places.at);
  const winning = match.outcome !== null ? rules.winning(state) : [];
  const stand = useRef<HTMLDivElement>(null);
  const lastDrop = useRef({ column: -1, at: -Infinity });
  /** When the board was touched. The event knows it better than the clock, because a slow computer gets around to it later. */
  const touchedAt = useRef(0);
  const remember = ({ timeStamp }: SyntheticEvent) => void (touchedAt.current = timeStamp);
  const drop = (column: number) => {
    const { column: before, at: then } = lastDrop.current;
    const at = touchedAt.current;
    if (column === before && at - then < ECHO) return;
    setAim(column);
    if (match.play(column)) lastDrop.current = { column, at };
    else if (!moves.includes(column) && moves.length > 0) refuse(stand.current!, api);
  };
  const press = usePress<HTMLButtonElement>((button) => drop(Number(button.dataset.place)));

  /** The hanging piece can also be pulled to another column: whoever lets go lets it fall. */
  const held = useRef<{ id: number; from: number } | null>(null);
  const columnAt = ({ clientX }: PointerEvent) => {
    const { left, width } = stand.current!.getBoundingClientRect();
    return Math.floor(((clientX - left) / width) * (cols + 2 * POST) - POST);
  };
  const isOn = (column: number) => column >= 0 && column < cols;
  const pull = {
    onPointerUpCapture: remember,
    onClickCapture: remember,
    onPointerDown: (event: PointerEvent) => void (held.current = { id: event.pointerId, from: columnAt(event) }),
    onPointerMove(event: PointerEvent) {
      if (held.current?.id !== event.pointerId) return;
      if (event.buttons === 0) held.current = null;
      else if (isOn(columnAt(event))) setAim(columnAt(event));
    },
    onPointerUp(event: PointerEvent) {
      const [hold, column] = [held.current, columnAt(event)];
      if (hold?.id !== event.pointerId) return;
      held.current = null;
      // Whoever has not moved has pressed the button of this column.
      if (column !== hold.from && isOn(column)) drop(column);
    },
    onPointerCancel: () => void (held.current = null),
  };
  const content = (column: number) => {
    const pieces = Array.from({ length: rows }, (_, i) => state.cells[(rows - 1 - i) * cols + column]!).filter((cell) => cell !== EMPTY);
    return pieces.length > 0 ? listOf(pieces.map((side) => names[Number(side)]!)) : t(S.empty);
  };
  const canPlay = moves.length > 0 && turn !== null;
  const over = tip ?? aim;
  return (
    <div ref={stand} className="lu-stand" data-held={isHeld || undefined} {...pull} role="group" aria-label={t(S.board)} style={{ '--c': `${size.width / (cols + 2 * POST)}px`, '--post': POST, '--sky': SKY, '--rim': RIM, '--rows': rows, '--cols': cols } as CSSProperties}>
      <div className="lu-back" />
      {tip !== null && <div className="lu-beam" style={{ '--x': tip } as CSSProperties} />}
      <div className="lu-pieces">
        {[...state.cells].map((side, cell) => {
          if (side === EMPTY) return null;
          const [x, y, order] = [cell % cols, Math.floor(cell / cols), winning.indexOf(cell)];
          return (
            <span key={cell} className="lu-piece" data-front={order >= 0 || undefined} style={{ '--x': x, '--y': y } as CSSProperties}>
              <span className="lu-fall" style={{ '--fall': y + 1, '--time': `${fallTime(y)}ms` } as CSSProperties} onAnimationEnd={({ animationName }) => animationName === 'lu-fall' && api.sfx('drop')}>
                <Piece side={Number(side) as Side} look={order >= 0 ? 'winning' : 'idle'} order={order} />
              </span>
            </span>
          );
        })}
      </div>
      <Front cols={cols} rows={rows} last={state.last} isOver={match.outcome !== null} />
      {canPlay && (
        <span className="lu-next" style={{ '--x': over } as CSSProperties} data-tip={tip !== null || undefined}>
          <span key={count} className="lu-hang" data-invite={count === 0 || undefined}>
            <Piece side={turn} />
          </span>
        </span>
      )}
      {Array.from({ length: cols }, (_, column) => (
        <button
          key={column}
          type="button"
          className="lu-column"
          style={{ '--x': column } as CSSProperties}
          data-last={last === column || undefined}
          data-open={moves.includes(column) || undefined}
          aria-label={t(S.holds, { place: placeName(column), what: content(column) })}
          onPointerEnter={({ pointerType }) => pointerType === 'mouse' && setAim(column)}
          {...press}
          {...places.of(column)}
          onFocus={() => {
            places.of(column).onFocus();
            setAim(column);
          }}
        />
      ))}
    </div>
  );
}

/** The front with its holes, drawn in hundredths of a column. */
function Front({ cols, rows, last, isOver }: { cols: number; rows: number; last: number | null; isOver: boolean }) {
  const id = useId();
  const [width, height] = [(cols + 2 * POST) * 100, (rows + 2 * RIM + FOOT) * 100];
  const [left, top, right, bottom] = [POST * 100 - 14, 0, width - POST * 100 + 14, (rows + 2 * RIM) * 100];
  const holes = Array.from({ length: cols * rows }, (_, cell) => ({ x: (POST + (cell % cols) + 0.5) * 100, y: (RIM + Math.floor(cell / cols) + 0.5) * 100 }));
  const r = HOLE * 100;
  const circles = holes.map(({ x, y }) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`).join('');
  const mark = last === null || isOver ? null : holes[last]!;
  const post = POST * 100 - 6;
  return (
    <svg className="lu-front" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2=".5" y2="1">
          <stop offset="0" stopColor="#B79BFF" />
          <stop offset=".35" stopColor="#8B5CF6" />
          <stop offset="1" stopColor="#6D3FE0" />
        </linearGradient>
        <linearGradient id={`${id}l`} x1=".15" y1=".05" x2=".85" y2=".95">
          <stop offset="0" stopColor="#47249E" />
          <stop offset=".5" stopColor="#6938D9" />
          <stop offset="1" stopColor="#D9CBFF" />
        </linearGradient>
        <linearGradient id={`${id}p`}>
          <stop offset="0" stopColor="#FFF0D2" />
          <stop offset=".35" stopColor="#F2C078" />
          <stop offset="1" stopColor="#C98A4B" />
        </linearGradient>
      </defs>
      <rect x={6} y={height - 40} width={width - 12} height={34} rx={17} fill="#8E5A34" />
      <rect x={6} y={height - 44} width={width - 12} height={34} rx={17} fill={`url(#${id}p)`} />
      <path fillRule="evenodd" fill="#47249E" transform="translate(0 9)" d={`M${left} ${top + 30}q0 -30 30 -30H${right - 30}q30 0 30 30V${bottom - 30}q0 30 -30 30H${left + 30}q-30 0 -30 -30Z${circles}`} />
      <path fillRule="evenodd" fill={`url(#${id}f)`} d={`M${left} ${top + 30}q0 -30 30 -30H${right - 30}q30 0 30 30V${bottom - 30}q0 30 -30 30H${left + 30}q-30 0 -30 -30Z${circles}`} />
      {holes.map(({ x, y }) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={r + 1.5} fill="none" stroke={`url(#${id}l)`} strokeWidth={7} />
      ))}
      {mark && <circle className="lu-last" cx={mark.x} cy={mark.y} r={r + 2} fill="none" stroke="#FFFFFF" strokeWidth={9} />}
      <rect x={left + 26} y={6} width={(right - left) * 0.3} height={5} rx={2.5} fill="#FFFFFF" opacity=".7" />
      {[2, width - post - 2].map((x) => (
        <g key={x}>
          <rect x={x} y={-18} width={post} height={height - 8} rx={post / 2} fill={`url(#${id}p)`} />
          <rect x={x + post * 0.24} y={-4} width={post * 0.16} height={90} rx={post * 0.08} fill="#FFFFFF" opacity=".75" />
        </g>
      ))}
    </svg>
  );
}
