// Where the car park, the road and the buttons go, on every shape of stage. Lengths of the park are in places.
import type { Size } from '@zero1/engine-sdk';
import { SIDE } from './jam.ts';

/** The kerb around the asphalt, and the green around the kerb. */
export const KERB = 0.22;
export const GREEN = 0.09;
export const PARK = SIDE + 2 * KERB;
/** So much green may lie beside the park for the road and the buttons. */
const WIDEST = 3.6;
/** The base below the cap of a button, as a share of the cap. */
export const LIP = 0.13;
/** Air between the edge of the toy and the edge of the stage, in pixels. */
const AIR = 4;

export interface Table {
  /** Pixels of one place. */
  unit: number;
  isWide: boolean;
  /** The whole toy, in pixels. */
  plate: { x: number; y: number; width: number; height: number };
  /** The upper left corner of the asphalt, in places from that of the toy. */
  park: { x: number; y: number };
  /** The box of the buttons, in pixels from the corner of the toy, and the size of one. */
  tools: { x: number; y: number; width: number; height: number; cap: number };
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Buttons on the left and the road on the right. */
function wide({ width, height }: Size, scale: number): Table {
  const cap = clamp(height * 0.13 * scale, 56, 92);
  const column = cap * 1.34;
  const tall = PARK + 2 * GREEN;
  const unit = Math.min((height - 2 * AIR) / tall, (width - 2 * AIR - column) / (PARK + GREEN + 0.3));
  const rest = (width - 2 * AIR) / unit - PARK;
  const left = Math.min(WIDEST, Math.max(column / unit, rest / 2));
  const right = Math.min(WIDEST, rest - left);
  const plate = { width: (left + PARK + right) * unit, height: tall * unit };
  return {
    unit,
    isWide: true,
    plate: { x: (width - plate.width) / 2, y: (height - plate.height) / 2, ...plate },
    park: { x: left + KERB, y: GREEN + KERB },
    tools: { x: 0, y: 0, width: left * unit, height: plate.height, cap },
  };
}

/** The park above, the buttons below. */
function upright({ width, height }: Size, scale: number): Table {
  // Three things stand there side by side, and the sign is as wide as two.
  const cap = clamp(Math.min(width * 0.15 * scale, width / 5.2), 56, 92);
  const row = cap * 1.26;
  const unit = Math.min((width - 2 * AIR) / (PARK + 2 * GREEN), (height - 2 * AIR - row) / (PARK + GREEN));
  const side = clamp(((width - 2 * AIR) / unit - PARK) / 2, GREEN, 1.6);
  // Some more green above and below, when there is room.
  const spare = Math.min(1.7 * unit, Math.max(0, height - 2 * AIR - row - (PARK + GREEN) * unit));
  const top = GREEN * unit + spare * 0.4;
  const plate = { width: (PARK + 2 * side) * unit, height: top + PARK * unit + row + spare * 0.6 };
  return {
    unit,
    isWide: false,
    plate: { x: (width - plate.width) / 2, y: (height - plate.height) / 2, ...plate },
    park: { x: side + KERB, y: top / unit + KERB },
    tools: { x: 0, y: top + PARK * unit, width: plate.width, height: row + spare * 0.6, cap },
  };
}

/** The arrangement with the larger places. */
export function layTable(size: Size, scale = 1): Table {
  const tables = [wide(size, scale), upright(size, scale)];
  return tables[0].unit >= tables[1].unit ? tables[0] : tables[1];
}
