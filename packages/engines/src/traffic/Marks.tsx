// What is painted on the asphalt for a moment: arrows where a vehicle can go, and where it should go.
import type { CSSProperties } from 'react';
import { Drawing } from '@zero1/art';
import { usePress } from '@zero1/engine-sdk';
import type { Look } from './fleet.ts';
import type { Vehicle } from './jam.ts';
import { vehiclePicture } from './vehicles.ts';

/** A free place in the lane of a vehicle, and where the vehicle stands when it covers it. */
export interface Spot {
  cell: number;
  to: number;
  direction: 1 | -1;
}
export function spotsOf({ length }: Vehicle, place: number, { from, to }: { from: number; to: number }): Spot[] {
  const before = Array.from({ length: place - from }, (_, i) => ({ cell: place - 1 - i, to: place - 1 - i, direction: -1 as const }));
  const behind = Array.from({ length: to - place }, (_, i) => ({ cell: place + length + i, to: place + 1 + i, direction: 1 as const }));
  return [...before, ...behind];
}

export function Arrow({ vehicle: { isAcross, lane }, spot, index, gate, isCalling, onPress }: { vehicle: Vehicle; spot: Spot; index: number; gate: number; isCalling: boolean; onPress(): void }) {
  const [col, row] = isAcross ? [spot.cell, lane] : [lane, spot.cell];
  const angle = isAcross ? (spot.direction > 0 ? 0 : 180) : spot.direction > 0 ? 90 : -90;
  // Keys drive the vehicle itself, so nobody has to come here with them.
  return (
    <button type="button" tabIndex={-1} aria-hidden className="tf-arrow" data-cell={`${col} ${row}`} data-calling={isCalling || undefined} data-painted={row === gate || undefined} style={{ '--col': col, '--row': row, '--angle': `${angle}deg`, '--turn': index } as CSSProperties} {...usePress(onPress)}>
      <svg viewBox="0 0 40 40">
        <path d="M13 8.5 26 21 13 33.5" className="tf-arrow-side" />
        <path d="M13 7 26 19.5 13 32" />
      </svg>
    </button>
  );
}

/** The vehicle as it will stand after the move. */
export function Ghost({ vehicle: { isAcross, lane, length }, look, to }: { vehicle: Vehicle; look: Look; to: number }) {
  const [col, row] = isAcross ? [to, lane] : [lane, to];
  return (
    <span className="tf-ghost" style={{ '--col': col, '--row': row, '--long': isAcross ? length : 1, '--high': isAcross ? 1 : length } as CSSProperties}>
      <Drawing svg={vehiclePicture(look.model, look.paint, look.heading)} />
    </span>
  );
}
