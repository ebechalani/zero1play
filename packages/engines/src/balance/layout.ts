// How a board lies on the screen: beside its joystick or above it, and turned when the screen is upright.
import type { Point } from './board.ts';

/** The wooden frame around the places, and the room that it needs when it leans. */
export const FRAME = 0.4;
const AIR = 0.12;
const GAP = 14;
/** Beside the board its ring glows at the edge of the screen. */
const EDGE = 12;
/** Beads of the row of numbers in one line beside the board. Fewer of them are larger ones. */
const PER_LINE = [5, 4, 3];
/** Height of the button "tilt the tablet" with its gap. */
const BUTTON = 76;

export interface View {
  cols: number;
  rows: number;
  mirrored: boolean;
  turned: boolean;
}

/** A point of the board as it is seen. */
export function seen({ rows, cols, mirrored, turned }: View, { x, y }: Point): Point {
  const across = mirrored ? cols - x : x;
  return turned ? { x: rows - y, y: across } : { x: across, y };
}
/** A direction on the board as it is seen, and the other way round. */
export function seenWay({ mirrored, turned }: View, { x, y }: Point): Point {
  const across = mirrored ? -x : x;
  return turned ? { x: -y, y: across } : { x: across, y };
}
export function wayOnBoard({ mirrored, turned }: View, { x, y }: Point): Point {
  const [across, down] = turned ? [y, -x] : [x, y];
  return { x: mirrored ? -across : across, y: down };
}

export interface Plan {
  /** The joystick stands beside the board, not below it. */
  isBeside: boolean;
  turned: boolean;
  /** Pixels of one place. */
  cell: number;
  /** Size of the joystick. */
  stick: number;
  /** Size of a bead in the row of numbers, and how many lie in one line. */
  bead: number;
  perLine: number;
}

export interface Needs {
  width: number;
  height: number;
  cols: number;
  rows: number;
  /** How many numbers the row shows. */
  beads: number;
  hasButton: boolean;
  scale: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** The largest beads beside the board that leave the joystick as it is, or at least large enough for a hand. */
function beadsBeside(beads: number, stick: number, height: number): Pick<Plan, 'bead' | 'perLine'> {
  const plans = PER_LINE.map((line) => {
    const perLine = Math.min(line, beads);
    const lines = Math.ceil(beads / perLine);
    const room = height - (lines > 2 ? stick : 104) - 12 - GAP;
    return { perLine, bead: Math.min((stick - 14) / perLine, 64, room / lines - 4) };
  });
  return plans.reduce((best, plan) => (plan.bead > best.bead * 1.05 ? plan : best));
}

/** The largest board that leaves enough room for a hand. */
export function planBoard({ width, height, cols, rows, beads, hasButton, scale }: Needs): Plan {
  const plans = [true, false].flatMap((isBeside) => {
    let stick = isBeside ? clamp(Math.min(width * 0.23, height * 0.52) * scale, 104, 250) : clamp(Math.min(height * 0.25, width * 0.44) * scale, 104, 210);
    let [bead, perLine] = [0, beads];
    if (isBeside) {
      const free = height - (hasButton ? BUTTON : 0);
      if (beads > 0) ({ bead, perLine } = beadsBeside(beads, stick, free));
      const rest = free - (beads > 0 ? Math.ceil(beads / perLine) * (bead + 4) + 12 + GAP : 0);
      stick = Math.max(96, Math.min(stick, rest));
    } else if (beads > 0) bead = Math.min((width - 16) / beads, 54, height * 0.12);
    const room = isBeside
      ? { width: width - Math.max(stick, beads > 0 ? perLine * bead + 14 : 0) - GAP - EDGE, height }
      : { width, height: height - stick - GAP - (beads > 0 ? bead + 12 + GAP / 2 : 0) };
    return [true, false].map((turned): Plan => {
      const [across, down] = turned ? [rows, cols] : [cols, rows];
      const cell = Math.min(room.width / (across + 2 * (FRAME + AIR)), room.height / (down + 2 * (FRAME + AIR)), 168);
      return { isBeside, turned, cell, stick, bead, perLine };
    });
  });
  return plans.reduce((best, plan) => (plan.cell > best.cell * 1.02 ? plan : best));
}
