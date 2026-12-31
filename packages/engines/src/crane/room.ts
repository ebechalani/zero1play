// Finds the arrangement in which the yard, the plan and the joystick are as big as possible.
import type { Size } from '@zero1/engine-sdk';

/** What surrounds the places of the yard, in shares of a place: the pillars, the beam with the cab above, the feet below. */
export const FRAME = { side: 0.4, top: 1.32, bottom: 0.34 } as const;
/** The same for the sheet with the plan, in shares of its own places. */
export const SHEET = { side: 0.24, top: 0.5, bottom: 0.24 } as const;

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Room {
  yard: Box;
  plan: Box;
  pad: Box;
  /** Pixels of one place in the yard and on the plan. */
  cell: number;
  small: number;
}

/** Sizes that are big enough: pixels on a normal screen, and shares of the shorter side on a whiteboard. */
const LARGEST = { cell: [136, 0.25], small: [84, 0.15], pad: [236, 0.3] } as const;
/** A joystick that is easy to hit. More room is better given to the yard. */
const COMFORTABLE = 176;
const PADS = [1, 0.92, 0.84, 0.76, 0.68, 0.6, 0.54] as const;
/** Places on the plan, compared with those in the yard. */
const SHARES = [0.46, 0.52, 0.58, 0.64, 0.7] as const;
/** The first ones win when others are not clearly better: the plan is above or beside the yard, and the hands are below. */
const SHAPES = ['side', 'tower', 'low', 'row'] as const;

export function arrange({ width, height }: Size, cols: number, rows: number, scale = 1): Room {
  const gap = Math.max(8, Math.min(width, height) * 0.03);
  const big = [cols + FRAME.side * 2, rows + FRAME.top + FRAME.bottom] as const;
  const sheet = [cols + SHEET.side * 2, rows + SHEET.top + SHEET.bottom] as const;
  const largest = (what: keyof typeof LARGEST) => Math.max(LARGEST[what][0], LARGEST[what][1] * Math.min(width, height)) * scale;
  let best: { room: Room; worth: number } | null = null;
  for (const [i, shape] of SHAPES.entries()) {
    for (const size of PADS) {
      const pad = Math.min(largest('pad'), Math.min(width, height) * 0.9) * size;
      for (const share of SHARES) {
        const [w, h] = [sheet[0] * share, sheet[1] * share];
        // How big a place can be: everything beside each other, then everything above each other.
        const cell = Math.floor(
          Math.min(
            largest('cell'),
            largest('small') / share,
            ...(shape === 'side'
              ? [(width - gap) / (big[0] + w), width - gap - pad > 0 ? (width - gap - pad) / big[0] : 0, height / big[1], (height - gap - pad) / h]
              : shape === 'row'
                ? [(width - gap * 2 - pad) / (big[0] + w), height / big[1], height / h]
                : shape === 'tower'
                  ? [width / big[0], (height - gap * 2 - pad) / (big[1] + h)]
                  : [width / big[0], (width - gap - pad) / w, (height - gap - pad) / big[1], (height - gap) / (big[1] + h)]),
          ),
        );
        if (cell < 12) continue;
        const small = Math.floor(cell * share);
        const worth = Math.log(cell) + Math.log(small) * 0.6 + Math.log(Math.min(pad, COMFORTABLE)) * 0.45 + pad * 0.0002 - i * 0.03;
        if (best && worth <= best.worth) continue;
        best = { worth, room: place({ width, height }, shape, gap, cell, small, pad, [cell * big[0], cell * big[1]], [small * sheet[0], small * sheet[1]]) };
      }
    }
  }
  return best?.room ?? place({ width, height }, 'side', gap, 12, 8, 60, [0, 0], [0, 0]);
}

type Pair = readonly [width: number, height: number];

/** Puts the three parts into the middle of the stage. */
function place(stage: Size, shape: (typeof SHAPES)[number], gap: number, cell: number, small: number, pad: number, yard: Pair, plan: Pair): Room {
  const box = (x: number, y: number, [width, height]: Pair): Box => ({ x: Math.round(x), y: Math.round(y), width, height });
  const { width, height } = stage;
  const across = (widths: number[], air: number) => (width - widths.reduce((a, b) => a + b, 0) - air * (widths.length - 1)) / 2;
  const down = (heights: number[], air: number) => (height - heights.reduce((a, b) => a + b, 0) - air * (heights.length - 1)) / 2;
  if (shape === 'side') {
    const column = Math.max(plan[0], pad);
    const air = Math.min(gap * 2.5, Math.max(gap, width - yard[0] - column));
    const left = across([yard[0], column], air);
    const right = left + yard[0] + air + column / 2;
    const between = Math.min(gap * 2.5, height - plan[1] - pad);
    const top = down([plan[1], pad], between);
    return { cell, small, yard: box(left, (height - yard[1]) / 2, yard), plan: box(right - plan[0] / 2, top, plan), pad: box(right - pad / 2, top + plan[1] + between, [pad, pad]) };
  }
  if (shape === 'row') {
    const air = Math.min(gap * 3, (width - yard[0] - plan[0] - pad) / 2);
    const left = across([yard[0], plan[0], pad], air);
    return {
      cell, small,
      yard: box(left, (height - yard[1]) / 2, yard),
      plan: box(left + yard[0] + air, (height - plan[1]) / 2, plan),
      pad: box(left + yard[0] + plan[0] + air * 2, (height - pad) / 2, [pad, pad]),
    };
  }
  if (shape === 'tower') {
    const air = Math.min(gap * 2, (height - yard[1] - plan[1] - pad) / 2);
    const top = down([plan[1], yard[1], pad], air);
    return {
      cell, small,
      plan: box((width - plan[0]) / 2, top, plan),
      yard: box((width - yard[0]) / 2, top + plan[1] + air, yard),
      pad: box((width - pad) / 2, top + plan[1] + yard[1] + air * 2, [pad, pad]),
    };
  }
  const below = Math.max(plan[1], pad);
  const air = Math.min(gap * 2, height - yard[1] - below);
  const top = down([yard[1], below], air);
  const between = Math.min(gap * 4, width - plan[0] - pad);
  const left = across([plan[0], pad], between);
  const middle = top + yard[1] + air + below / 2;
  return {
    cell, small,
    yard: box((width - yard[0]) / 2, top, yard),
    plan: box(left, middle - plan[1] / 2, plan),
    pad: box(left + plan[0] + between, middle - pad / 2, [pad, pad]),
  };
}
