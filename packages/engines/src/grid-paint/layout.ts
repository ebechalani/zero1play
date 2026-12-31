// Finds the arrangement in which the squares are biggest: on a wide screen the pattern lies beside
// our own sheet, on a phone it is smaller and shares a strip with the pots.

/** Pixels from the left and upper edge of the stage. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Room {
  /** Side of a square, on our own sheet and on the pattern. */
  cell: number;
  modelCell: number;
  /** Pots. */
  button: number;
  buttonCols: number;
  sheet: Box;
  /** Null when there is no pattern. */
  model: Box | null;
  pots: Box;
}

export interface Wish {
  width: number;
  height: number;
  cols: number;
  rows: number;
  hasModel: boolean;
  /** A mirror between two halves takes this much of a square. */
  mirror?: { across: boolean; down: boolean };
  buttons: number;
  /** Bigger pieces for whiteboards. */
  scale: number;
  /** Whoever reads from right to left starts with the pattern on the right. The boards themselves are never mirrored. */
  isRtl: boolean;
}

/** The rim of a board, in squares. */
export const RIM = 0.3;
/** The mirror, in squares. */
export const MIRROR = 0.5;
/** So far the ends of a mirror stand out, in squares. */
export const KNOB = 0.42;
const MOST = 168;
/** Free on all sides. */
const EDGE = 6;
const BUTTONS = [96, 88, 80, 72, 64, 58, 52, 48];
const SHARES = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.42];

type Pack = 'row' | 'column' | 'strip-above' | 'strip-beside' | 'row-side' | 'column-side';

/** Below the size of a finger every pixel counts double, and beyond a certain size it does not count for much. */
const worth = (cell: number) => 2.4 * Math.min(cell, 44) + Math.max(0, Math.min(cell, 90) - 44) + 0.35 * Math.max(0, cell - 90);
/** Once the squares are big enough, small pots grow before the squares do. */
const worthOfPot = (button: number, cell: number) => 0.32 * Math.min(button, 84) + (cell > 44 ? 0.6 * Math.min(button - 48, 16) : 0);

export function planRoom({ width: fullWidth, height: fullHeight, cols, rows, hasModel, mirror, buttons, scale, isRtl }: Wish): Room {
  // The lips and shadows of the boards need a little room.
  const [width, height] = [fullWidth - 2 * EDGE, fullHeight - 2 * EDGE];
  const gap = Math.max(8, Math.min(32, Math.min(width, height) * 0.035));
  // The ends of a mirror look out over the rim.
  const across = cols + 2 * RIM + (mirror?.across ? MIRROR : 0) + (mirror?.down ? 2 * KNOB : 0);
  const down = rows + 2 * RIM + (mirror?.down ? MIRROR : 0) + (mirror?.across ? 2 * KNOB : 0);
  const potGap = (button: number) => button * 0.14;
  const lengthOf = (count: number, button: number) => count * button + (count - 1) * potGap(button);
  const packs: Pack[] = hasModel ? ['row', 'column', 'strip-above', 'strip-beside', 'row-side', 'column-side'] : ['row', 'row-side'];

  let best: { score: number; pack: Pack; cell: number; share: number; button: number; perRow: number } | null = null;
  for (const button of BUTTONS) {
    for (let perRow = 1; perRow <= buttons; perRow++) {
      const [w, h] = [lengthOf(perRow, button), lengthOf(Math.ceil(buttons / perRow), button)];
      if (w > width || h > height) continue;
      for (const pack of packs) {
        for (const share of hasModel ? SHARES : [0]) {
          const both = 1 + share;
          const between = hasModel ? gap : 0;
          const limits: Record<Pack, number[]> = {
            row: [(width - between) / (across * both), (height - h - gap) / down],
            column: [width / across, (height - h - gap - between) / (down * both)],
            'row-side': [(width - w - gap - between) / (across * both), height / down],
            'column-side': [(width - w - gap) / across, (height - between) / (down * both)],
            'strip-above': [width / across, (width - gap - w) / (across * share), (height - gap) / (down * both), (height - gap - h) / down],
            'strip-beside': [height / down, (height - gap - h) / (down * share), (width - gap) / (across * both), (width - gap - w) / across],
          };
          const cell = Math.min(MOST * scale, ...limits[pack]);
          if (cell <= 0) continue;
          // Our own squares count most: fingers have to hit them. The pattern has to be seen, and the pots too.
          const score = worth(cell) + worth(cell * share) * 0.7 + worthOfPot(button, cell);
          if (!best || score > best.score) best = { score, pack, cell, share, button, perRow };
        }
      }
    }
  }
  const { pack, cell, share, button, perRow } = best ?? { pack: 'row' as const, cell: 1, share: hasModel ? 1 : 0, button: BUTTONS.at(-1)!, perRow: buttons };

  /* Where everything lies, in the middle of the stage. */
  const board = { width: across * cell, height: down * cell };
  const model = { width: board.width * share, height: board.height * share };
  const pots = { width: lengthOf(perRow, button), height: lengthOf(Math.ceil(buttons / perRow), button) };
  const between = hasModel ? gap : 0;
  const put = (boxes: { sheet: [number, number]; model: [number, number]; pots: [number, number] }): Room => {
    const all = [{ ...board, at: boxes.sheet }, ...(hasModel ? [{ ...model, at: boxes.model }] : []), { ...pots, at: boxes.pots }];
    const [w, h] = [Math.max(...all.map((box) => box.at[0] + box.width)), Math.max(...all.map((box) => box.at[1] + box.height))];
    const at = ([x, y]: [number, number], box: { width: number; height: number }): Box => ({ x: EDGE + (width - w) / 2 + (isRtl ? w - x - box.width : x), y: y + EDGE + (height - h) / 2, ...box });
    const knobs = { x: mirror?.down ? KNOB * cell : 0, y: mirror?.across ? KNOB * cell : 0 };
    const outer = at(boxes.sheet, board);
    const sheet = { x: outer.x + knobs.x, y: outer.y + knobs.y, width: outer.width - 2 * knobs.x, height: outer.height - 2 * knobs.y };
    return { cell, modelCell: cell * share, button, buttonCols: perRow, sheet, model: hasModel ? at(boxes.model, model) : null, pots: at(boxes.pots, pots) };
  };
  const mid = (outer: number, inner: number) => (outer - inner) / 2;
  if (pack === 'row' || pack === 'row-side') {
    const boards = { width: model.width + between + board.width, height: board.height };
    const modelY = mid(board.height, model.height);
    if (pack === 'row-side') return put({ model: [0, Math.max(0, mid(pots.height, board.height)) + modelY], sheet: [model.width + between, Math.max(0, mid(pots.height, board.height))], pots: [boards.width + gap, Math.max(0, mid(board.height, pots.height))] });
    const left = Math.max(0, mid(pots.width, boards.width));
    return put({ model: [left, modelY], sheet: [left + model.width + between, 0], pots: [Math.max(0, mid(boards.width, pots.width)), board.height + gap] });
  }
  if (pack === 'column' || pack === 'column-side') {
    const top = model.height + between;
    const modelX = mid(board.width, model.width);
    if (pack === 'column-side') return put({ model: [modelX, 0], sheet: [0, top], pots: [board.width + gap, Math.max(0, mid(top + board.height, pots.height))] });
    const left = Math.max(0, mid(pots.width, board.width));
    return put({ model: [left + modelX, 0], sheet: [left, top], pots: [Math.max(0, mid(board.width, pots.width)), top + board.height + gap] });
  }
  if (pack === 'strip-above') {
    const strip = { width: model.width + gap + pots.width, height: Math.max(model.height, pots.height) };
    const [stripX, boardX] = [Math.max(0, mid(board.width, strip.width)), Math.max(0, mid(strip.width, board.width))];
    return put({ model: [stripX, mid(strip.height, model.height)], pots: [stripX + model.width + gap, mid(strip.height, pots.height)], sheet: [boardX, strip.height + gap] });
  }
  const strip = { width: Math.max(model.width, pots.width), height: model.height + gap + pots.height };
  const [stripY, boardY] = [Math.max(0, mid(board.height, strip.height)), Math.max(0, mid(strip.height, board.height))];
  return put({ model: [mid(strip.width, model.width), stripY], pots: [mid(strip.width, pots.width), stripY + model.height + gap], sheet: [strip.width + gap, boardY] });
}
