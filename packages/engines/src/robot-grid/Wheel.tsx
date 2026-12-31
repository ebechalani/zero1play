import { Fragment, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Drawing, Icon } from '@zero1/art';
import { DragPiece, DropTarget, Tile, usePress, type PieceState } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { WHEEL_BODY } from './drawings.ts';
import { WHEEL, type StagePlan } from './layout.ts';
import { OrderMark } from './OrderMark.tsx';
import { COMMANDS, S, TIMES_OF } from './strings.ts';
import { ROUNDS, type Turning, type WheelOrder } from './wheel.ts';

export interface WheelBead {
  id: string;
  type: WheelOrder;
}
const SLOT = 'slot:';
export const slotId = (index: number) => `${SLOT}${index}`;
export const slotOf = (targetId: string) => (targetId.startsWith(SLOT) ? Number(targetId.slice(SLOT.length)) : null);
/** From the middle of the wheel to the middle of its beads, as a share of its side. */
const RADIUS = 0.33;
/** On a smaller wheel, plus and minus would cover the orders. Touching the number is enough there. */
const BUTTONS_FROM = 135;

interface WheelProps {
  plan: StagePlan;
  slots: readonly (WheelBead | null)[];
  turning: Turning;
  times: number | null;
  /** The round that is running, and the place that is. */
  running: { round: number; slot: number; acts: boolean } | null;
  /** The place for the next order. */
  next: number | null;
  /** That place asks for attention. */
  calling: boolean;
  stateOf(slot: number): PieceState;
  /** The number needs another look. */
  isTimesWanted: boolean;
  still: boolean;
  /** What the middle shows when the wheel turns until the robot is there. */
  goal: ReactNode;
  onTimes(times: number): void;
  onTakeOut(slot: number): void;
}

/** A wheel with a few places for orders. It runs them one after the other, again and again. It turns the same way in every language. */
export function Wheel({ plan, slots, turning, times, running, next, calling, stateOf, isTimesWanted, still, goal, onTimes, onTakeOut }: WheelProps) {
  const { t, tn, n } = useLocale();
  const { string: room, bead: size } = plan;
  const side = size * WHEEL;
  const angleOf = (slot: number) => (slot * 360) / slots.length;
  const spot = (slot: number): CSSProperties => {
    const angle = (angleOf(slot) * Math.PI) / 180;
    return { left: side * (0.5 + RADIUS * Math.sin(angle)) - size / 2, top: side * (0.49 - RADIUS * Math.cos(angle)) - size / 2, width: size, height: size };
  };
  const change = (by: 1 | -1) => {
    const wanted = times! + by;
    onTimes(wanted > ROUNDS.max ? ROUNDS.min : wanted < ROUNDS.min ? ROUNDS.max : wanted);
  };
  const more = usePress<HTMLButtonElement>(() => change(1));
  const less = usePress<HTMLButtonElement>(() => change(-1));
  const hub = usePress<HTMLButtonElement>(() => change(1));
  const turn = (event: KeyboardEvent) => {
    const by = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : null;
    if (!by) return;
    event.preventDefault();
    change(by);
  };
  const shown = n(running?.round ?? times ?? 0);
  // The hand of the wheel only goes forwards, also from the last place to the first.
  const hand = running ? (running.round - 1) * 360 + angleOf(running.slot) : 0;
  return (
    <div
      className="rg-wheel"
      role="group"
      aria-label={t(S.wheel)}
      data-turning={turning}
      style={{ insetInlineStart: room.x + (room.width - side) / 2, top: room.y + (room.height - side) / 2, width: side, height: side, '--b': `${size}px`, '--piece-w': `${size}px` } as CSSProperties}
    >
      <Drawing svg={WHEEL_BODY} className="rg-wheel-body" />
      {/* Between the places, and three of them when there is only one place. */}
      {(slots.length === 1 ? [90, 180, 270] : slots.map((_, slot) => angleOf(slot) + 180 / slots.length)).map((angle) => (
        <i key={angle} className="rg-wheel-way" style={{ transform: `rotate(${angle}deg)` }} />
      ))}
      <i className="rg-wheel-hand" data-on={running !== null || undefined} style={{ transform: `rotate(${hand}deg)` }} />
      {slots.map((bead, slot) => (
        <DropTarget key={slotId(slot)} id={slotId(slot)} label={t(S.place, { n: n(slot + 1) })} className="rg-slot" style={spot(slot)}>
          {!bead && <i className="rg-place" data-next={slot === next || undefined} data-calling={(calling && slot === next) || undefined} data-hint={stateOf(slot) === 'hint' || undefined} />}
          {bead && (
            <Fragment key={bead.id}>
              <DragPiece id={bead.id} label={t(S.bead, { n: n(slot + 1), bead: t(COMMANDS[bead.type].name) })} disabled={still} className={running?.slot === slot ? `rg-bead rg-lit${running.acts ? '' : ' rg-idle'}` : 'rg-bead'}>
                <Tile paint={COMMANDS[bead.type].paint} state={stateOf(slot)}>
                  <OrderMark type={bead.type} />
                </Tile>
              </DragPiece>
              <button
                type="button"
                className="rg-take-out"
                aria-label={t(S.takeOut, { bead: t(COMMANDS[bead.type].name) })}
                onClickCapture={(event) => {
                  // The drag area would look for the nearest place for the bead in hand.
                  event.stopPropagation();
                  onTakeOut(slot);
                }}
              >
                <Icon name="trash" />
              </button>
            </Fragment>
          )}
        </DropTarget>
      ))}
      {turning === 'set' ? (
        <>
          <button type="button" className="rg-hub" data-hint={isTimesWanted || undefined} aria-label={tn(TIMES_OF, times!)} aria-disabled={still || undefined} onKeyDown={turn} {...hub}>
            <b>{shown}</b>
            <Icon name="repeat" />
          </button>
          {side >= BUTTONS_FROM && (
            <>
              <button type="button" className="rg-turns" data-side="less" aria-label={t(S.less)} aria-disabled={still || undefined} {...less}>
                <Icon name="minus" />
              </button>
              <button type="button" className="rg-turns" data-side="more" aria-label={t(S.more)} aria-disabled={still || undefined} {...more}>
                <Icon name="plus" />
              </button>
            </>
          )}
        </>
      ) : (
        <span className="rg-hub" role="img" aria-label={turning === 'until' ? t(S.untilThere) : tn(TIMES_OF, times!)}>
          {turning === 'until' ? goal : <b>{shown}</b>}
          <Icon name="repeat" />
        </span>
      )}
    </div>
  );
}
