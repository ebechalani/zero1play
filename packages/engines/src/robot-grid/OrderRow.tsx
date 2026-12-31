import { useRef, type CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import { Tile, type PieceState } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Cord } from './Cord.tsx';
import { MARGIN, PITCH } from './layout.ts';
import type { ReadPlan } from './readLayout.ts';
import { COMMANDS, S } from './strings.ts';
import type { Command } from './world.ts';

interface OrderRowProps {
  plan: ReadPlan;
  orders: readonly Command[];
  /** The order that is followed right now. */
  current: number | null;
  stateOf(index: number): PieceState;
  /** With their numbers the orders can be found again on the map. */
  numbered: boolean;
  isFound: boolean;
  /** Somebody touched an order and wants to hear it. */
  onPress(order: Command): void;
}

/** The orders on their string. They cannot be moved, but each of them says its name. The last thing on the string is a surprise. */
export function OrderRow({ plan, orders, current, stateOf, numbered, isFound, onPress }: OrderRowProps) {
  const { t, n } = useLocale();
  const box = useRef<HTMLDivElement>(null);
  const { string: room, bead: size, perRow } = plan;
  const count = orders.length + 1;
  const rows = Math.ceil(count / perRow);
  const across = Math.min(count, perRow);
  const [width, height] = [((across - 1) * PITCH.x + 1 + MARGIN * 2) * size, ((rows - 1) * PITCH.y + 1 + MARGIN * 2) * size];
  const spot = (index: number): CSSProperties => ({
    insetInlineStart: (MARGIN + (index % perRow) * PITCH.x) * size,
    top: (MARGIN + Math.floor(index / perRow) * PITCH.y) * size,
    width: size,
    height: size,
  });
  const lines = Array.from({ length: rows }, (_, row) => ({ from: 0, to: Math.min(perRow, count - row * perRow) - 1 }));
  return (
    <div
      ref={box}
      className="rg-string rg-orders"
      role="group"
      aria-label={t(S.orders)}
      style={{ insetInlineStart: room.x + (room.width - width) / 2, top: room.y + (room.height - height) / 2, width, height, '--b': `${size}px` } as CSSProperties}
    >
      <Cord rows={lines} bead={size} width={width} height={height} />
      {orders.map((order, i) => {
        const { name, icon, paint } = COMMANDS[order];
        return (
          <div key={i} className="rg-bead rg-order" data-current={i === current || undefined} style={spot(i)}>
            <Tile paint={paint} state={stateOf(i)} label={t(S.bead, { n: n(i + 1), bead: t(name) })} onPress={() => onPress(order)}>
              <Icon name={icon} />
            </Tile>
            {numbered && <small aria-hidden>{n(i + 1)}</small>}
          </div>
        );
      })}
      <div className="rg-bead rg-surprise" data-found={isFound || undefined} style={spot(orders.length)}>
        <Tile paint="yellow" label={t(S.surprise)} state={isFound ? 'correct' : 'idle'}>
          <Icon name="gift" />
        </Tile>
      </div>
    </div>
  );
}
