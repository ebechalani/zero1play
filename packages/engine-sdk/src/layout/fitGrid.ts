// How to arrange pieces so that they are as big as possible and nothing needs to scroll.

export interface FitOptions {
  /** Number of pieces. */
  count: number;
  /** Room for them, in pixels. */
  width: number;
  height: number;
  /** Space between two pieces. */
  gap?: number;
  /** Width of a piece divided by its height. */
  aspect?: number;
  /** Largest width of a piece. */
  max?: number;
  /** A fixed number of columns, for lists that have to line up. */
  cols?: number;
}

export interface Grid {
  cols: number;
  rows: number;
  /** Size of one piece, in whole pixels. */
  width: number;
  height: number;
  gap: number;
}

/** Pieces may be this much smaller when that avoids a lonely one in the last row. */
const TIDINESS = 0.08;

/** The arrangement with the largest pieces. With equal sizes the one that looks best in the room wins. */
export function fitGrid({ count, width, height, gap = 0, aspect = 1, max = Infinity, cols: fixed }: FitOptions): Grid {
  let best: Grid = { cols: 0, rows: 0, width: 0, height: 0, gap };
  let bestScore = -Infinity;
  for (let cols = fixed ?? 1; cols <= (fixed ?? count); cols++) {
    const rows = Math.ceil(count / cols);
    const roomX = (width - gap * (cols - 1)) / cols;
    const roomY = (height - gap * (rows - 1)) / rows;
    const size = Math.min(roomX, roomY * aspect, max);
    if (size < 1) continue;
    const piece = { width: Math.floor(size), height: Math.floor(size / aspect) };
    const empty = (cols * rows - count) / cols;
    const shape = (cols * piece.width + gap * (cols - 1)) / (rows * piece.height + gap * (rows - 1));
    const mismatch = Math.abs(Math.log(shape / (width / height)));
    // The shape only decides between arrangements that are equally good.
    const score = size * (1 - TIDINESS * empty) - mismatch * 0.01;
    if (score > bestScore) {
      best = { cols, rows, ...piece, gap };
      bestScore = score;
    }
  }
  return best;
}

export const gridWidth = ({ cols, width, gap }: Grid) => Math.max(0, cols * width + (cols - 1) * gap);
export const gridHeight = ({ rows, height, gap }: Grid) => Math.max(0, rows * height + (rows - 1) * gap);

/** What one half of a stage shows: how many pieces, their shape, and how big they would like to be. */
export type Pieces = Pick<FitOptions, 'count' | 'aspect' | 'cols'> & {
  /** The width that would be ideal on a tablet. On a whiteboard it grows with the stage. */
  max: number;
};

/** Height of the stage on a usual tablet or school computer. */
const USUAL_STAGE = 640;

/** The further away a class stands, the bigger the screen, and the bigger the pieces have to be. */
export const growthOf = ({ width, height }: { width: number; height: number }) => Math.max(1, Math.min(width, height) / USUAL_STAGE);

export interface StagePlan {
  /** Side by side, or one above the other. */
  direction: 'row' | 'column';
  question: Grid;
  tray: Grid;
}

export interface StageRoom {
  width: number;
  height: number;
  gap: number;
  /** Space between the edge of the tray and its pieces. */
  padding: number;
}

/** The short side of a piece that small fingers hit and small eyes recognise with ease. */
const COMFORTABLE = 96;

/**
 * How content a half is with the size of its pieces, from 0 to 1. First everybody
 * gets a comfortable size, then the wishes count: baskets grow bigger than the
 * things that go into them.
 */
function contentment(grid: Grid, { max, aspect = 1 }: Pieces): number {
  const size = Math.min(grid.width, grid.height);
  const wish = Math.min(max, max / aspect);
  if (wish <= COMFORTABLE) return size / wish;
  return size < COMFORTABLE ? (0.4 * size) / COMFORTABLE : 0.4 + (0.6 * (size - COMFORTABLE)) / (wish - COMFORTABLE);
}

/** Shares of the stage to try for the question. */
const SHARES = Array.from({ length: 31 }, (_, i) => 0.2 + i * 0.02);

/** Finds the best way to share a stage between the question and the tray of pieces. */
export function planStage(room: StageRoom, asked: Pieces, offered: Pieces, only?: StagePlan['direction']): StagePlan {
  const { width, height, gap, padding } = room;
  const [question, tray] = [asked, offered].map((pieces) => ({ ...pieces, max: pieces.max * growthOf(room) }));
  let best: StagePlan | null = null;
  let bestScore = -Infinity;
  // Above each other comes first and wins a draw: the tray is then close to the hands, also in front of a whiteboard.
  for (const direction of only ? [only] : (['column', 'row'] as const)) {
    for (const share of SHARES) {
      const [across, along] = direction === 'column' ? [width, height - gap] : [height, width - gap];
      const box = (part: number, inset: number) => {
        const [a, b] = [across - 2 * inset, along * part - 2 * inset];
        return direction === 'column' ? { width: a, height: b } : { width: b, height: a };
      };
      const plan = {
        direction,
        question: fitGrid({ ...question, ...box(share, 0), gap }),
        tray: fitGrid({ ...tray, ...box(1 - share, padding), gap }),
      };
      const [q, t] = [contentment(plan.question, question), contentment(plan.tray, tray)];
      // The smaller half counts most: a game is only as playable as its smallest pieces.
      const score = Math.min(q, t) + (q + t) * 0.1;
      if (score > bestScore + 0.005) {
        best = plan;
        bestScore = score;
      }
    }
  }
  return best!;
}
