import { Fragment, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react';
import { Icon } from '@zero1/art';
import { DragPiece, DropTarget, NumberTile, Tile, type PieceState } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { newBeadOf } from './Controls.tsx';
import { Cord } from './Cord.tsx';
import { MARGIN, PITCH, type Box, type Gap, type StringCell, type StringLayout } from './layout.ts';
import { find, isRing, placeOf, TIMES, type Bead, type Place, type Ring } from './program.ts';
import { COMMANDS, S, TIMES_OF } from './strings.ts';

type Digits = (value: number) => string;
/** "3" on the string, "3.1" inside its third bead. */
export const numberAt = (program: readonly Bead[], { ring, index }: Place, n: Digits): string =>
  ring === null ? n(index + 1) : `${n(program.findIndex((bead) => bead.id === ring) + 1)}.${n(index + 1)}`;
export function numberOf(program: readonly Bead[], id: string, n: Digits): string {
  const place = placeOf(program, id);
  return place ? numberAt(program, place, n) : '';
}

interface BeadStringProps {
  room: Box;
  layout: StringLayout;
  program: readonly Bead[];
  /** For screen readers. */
  label: string;
  /** Where the next bead goes. */
  next: Place;
  /** That place asks for attention. */
  calling: boolean;
  /** Beads that are running, or that need a look. */
  stateOf(id: string): PieceState | 'lit';
  /** How the number on a ring looks. */
  timesState(id: string): PieceState;
  /** Which time a ring is going round. Null when it is not running. */
  timesNow(id: string): number | null;
  /** This bead should leave the string: its button to take it out is there without a touch. */
  spare: string | null;
  /** Beads cannot be touched, for example while the robot walks. */
  still: boolean;
  onInto(ring: string | null): void;
  onTimes(id: string, times: number): void;
  onTakeOut(id: string): void;
}

/** A string of beads that run one after the other. Rings hold beads that run again and again. */
export function BeadString({ room, layout, program, label, next, calling, stateOf, timesState, timesNow, spare, still, onInto, onTimes, onTakeOut }: BeadStringProps) {
  const { t, tn, n, listOf } = useLocale();
  const { cells, rings, gaps, rows, bead: size } = layout;
  const across = Math.max(...cells.map(({ col }) => col)) + 1;
  const [width, height] = [((across - 1) * PITCH.x + 1 + MARGIN * 2) * size, ((rows - 1) * PITCH.y + 1 + MARGIN * 2) * size];
  const x = (col: number) => (MARGIN + col * PITCH.x) * size;
  const y = (row: number) => (MARGIN + row * PITCH.y) * size;
  const spot = ({ row, col }: StringCell): CSSProperties => ({ insetInlineStart: x(col), top: y(row), width: size, height: size });
  const between = ({ row, from, to }: Gap): CSSProperties => ({
    insetInlineStart: from === 0 ? 0 : x(from),
    top: y(row) - ((PITCH.y - 1) / 2) * size,
    width: (to >= across ? width : x(to)) - (from === 0 ? 0 : x(from)),
    height: PITCH.y * size,
  });

  const nameOf = (id: string) => {
    const bead = find(program, id)!;
    return t(S.bead, { n: numberOf(program, id, n), bead: t(COMMANDS[bead.type].name) });
  };
  const ringOf = (id: string) => find(program, id) as Ring;
  const isNext = (ring: string | null, index: number) => next.ring === ring && next.index === index;
  /** At the end there is a place to see. Between two beads only a line shows where the next one goes. */
  const isBetween = ({ ring, index }: Gap) => index < (ring === null ? program : ringOf(ring).body).length;
  const place = (gap: Gap) => (gap.ring === null ? t(S.place, { n: n(gap.index + 1) }) : listOf([t(S.inside), t(S.place, { n: n(gap.index + 1) })]));

  const show = (cell: StringCell) => {
    switch (cell.kind) {
      case 'bead': {
        const { bead } = cell;
        const state = stateOf(bead.id);
        const { icon, paint } = COMMANDS[bead.type];
        return (
          <Fragment key={bead.id}>
            <DragPiece id={bead.id} label={nameOf(bead.id)} disabled={still} className={state === 'lit' ? 'rg-bead rg-lit' : 'rg-bead'} style={spot(cell)}>
              <Tile paint={paint} state={state === 'lit' ? 'idle' : state}>
                <Icon name={icon} />
              </Tile>
            </DragPiece>
            {/* Appears while the bead is in hand. Dragging it off the string or the Delete key do the same. */}
            <button
              type="button"
              className="rg-take-out"
              data-shown={bead.id === spare || undefined}
              aria-label={t(S.takeOut, { bead: nameOf(bead.id) })}
              style={{ insetInlineStart: x(cell.col), top: y(cell.row) }}
              onClickCapture={(event) => {
                // The drag area would look for the nearest place for the bead in hand.
                event.stopPropagation();
                onTakeOut(bead.id);
              }}
            >
              <Icon name="trash" />
            </button>
          </Fragment>
        );
      }
      case 'times': {
        const { times } = ringOf(cell.ring);
        const turn = (event: KeyboardEvent) => {
          const step = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0;
          if (!step) return;
          event.preventDefault();
          onTimes(cell.ring, times + step);
        };
        return (
          <div key={`times:${cell.ring}`} className="rg-times" style={spot(cell)} onKeyDown={turn}>
            <NumberTile
              value={timesNow(cell.ring) ?? times}
              paint="white"
              label={tn(TIMES_OF, times)}
              state={still ? 'idle' : timesState(cell.ring)}
              onPress={() => !still && onTimes(cell.ring, times >= TIMES.max ? TIMES.min : times + 1)}
            />
          </div>
        );
      }
      case 'inside': {
        const isHere = isNext(cell.ring, ringOf(cell.ring).body.length);
        return (
          <button
            key={`inside:${cell.ring}`}
            type="button"
            className="rg-place"
            data-next={isHere || undefined}
            data-calling={(calling && isHere) || undefined}
            aria-label={t(isHere ? S.nextHere : S.inside)}
            style={spot(cell)}
            onClick={() => onInto(cell.ring)}
          />
        );
      }
      case 'free': {
        const isEnd = cell.number === 0;
        const isHere = isEnd && isNext(null, program.length);
        if (!isEnd) return <i key={`free${cell.number}`} className="rg-place" style={spot(cell)} />;
        return (
          <button
            key="end"
            type="button"
            className="rg-place"
            data-next={isHere || undefined}
            data-calling={(calling && isHere) || undefined}
            aria-label={t(isHere ? S.nextHere : S.place, { n: n(program.length + 1) })}
            style={spot(cell)}
            onClick={() => onInto(null)}
          />
        );
      }
    }
  };

  const lines = Array.from({ length: rows }, (_, row) => {
    const cols = cells.filter((cell) => cell.row === row).map(({ col }) => col);
    return { from: Math.min(...cols), to: Math.max(...cols) };
  });
  /** Any empty place behind the last bead means the end of the string, not only the first of them. */
  const pressString = (event: MouseEvent) => {
    if (!(event.target as Element).closest('button, [data-piece], [data-place], .rg-ring')) onInto(null);
  };

  return (
    <DropTarget
      id="string"
      label={label}
      role="group"
      aria-label={label}
      className="rg-string"
      onClick={pressString}
      style={{ insetInlineStart: room.x + (room.width - width) / 2, top: room.y + (room.height - height) / 2, width, height, '--b': `${size}px` } as CSSProperties}
    >
      <Cord rows={lines} bead={size} width={width} height={height} />
      {rings.map(({ ring, row, from, to, starts, ends }) => (
        <i
          key={`${ring}:${row}`}
          className="rg-ring"
          data-starts={starts || undefined}
          data-ends={ends || undefined}
          onClick={() => onInto(ring)}
          style={{ insetInlineStart: x(from) - size * 0.1, width: x(to) - x(from) + size * 1.2, top: y(row) - size * 0.1, height: size * 1.2 }}
        />
      ))}
      {gaps.map((gap) => (
        <DropTarget
          key={gap.id}
          id={gap.id}
          label={place(gap)}
          className="rg-gap"
          data-next={(isNext(gap.ring, gap.index) && isBetween(gap)) || undefined}
          accepts={(pieceId) => gap.ring === null || !(newBeadOf(pieceId) === 'repeat' || isRing(find(program, pieceId)))}
          style={between(gap)}
        >
          <i className="rg-caret" style={{ insetInlineStart: x(gap.line) - ((PITCH.x - 1) / 2) * size - (gap.from === 0 ? 0 : x(gap.from)) }} />
        </DropTarget>
      ))}
      {cells.map(show)}
    </DropTarget>
  );
}
