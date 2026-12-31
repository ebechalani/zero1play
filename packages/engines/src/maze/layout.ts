// How big the maze gets on a stage, whether it stands upright, and where the buttons go.
import { viewOf, type Maze, type View } from './maze.ts';

export type Mode = 'see' | 'turns' | 'dark';
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What surrounds the places, measured in places: the outer walls, and the thick edge of the board below. */
export const RIM = { side: 0.33, top: 0.42, bottom: 0.56 } as const;
/** Pixels that a place needs at least, for a finger on a phone and for one on a tablet. */
export const LEAST = { phone: 34, tablet: 44 } as const;
/** A stage with a side below this is a phone. */
const PHONE = 480;
/** Even three places on a whiteboard are not bigger. */
const MOST = 170;
/** The base below the cap of a button, as a share of the cap. */
export const LIP = 0.13;
const GAP = 0.16;
/** The tray around the orders, as a share of a cap. */
const TRAY = 0.2;
const BUTTON = { least: 64, most: 128, share: 0.24 } as const;
/** Bigger buttons may take so much from the maze. */
const TAKES = 0.03;
/** It has to be worth it to turn a maze around. */
const WORTH = 1.04;

export interface StagePlan {
  /** Which of the mazes of the round is played. */
  index: number;
  view: View;
  isTurned: boolean;
  /** Pixels from one place to the next. */
  place: number;
  board: Box;
  /** Where the buttons and their tray are, or null when there are none. Like the board, they stand in the same place in every language. */
  buttons: (Box & { size: number; gap: number; tray: number; isRow: boolean }) | null;
}

export interface StageWish {
  width: number;
  height: number;
  scale: number;
  mode: Mode;
  mazes: readonly Pick<Maze, 'cols' | 'rows'>[];
  /** The maze that is being played already. It stays, even when the window gets smaller. */
  playing: number | null;
}

/** The buttons, beside each other or in two rows. A single one needs no tray. */
function buttonRoom(mode: Mode, size: number, isRow: boolean) {
  const gap = size * GAP;
  const [cols, rows, tray] = mode === 'dark' ? [1, 1, 0] : [...(isRow ? [3, 1] : [2, 2]), size * TRAY];
  return { gap, tray, width: cols * size + (cols - 1) * gap + 2 * tray, height: rows * size * (1 + LIP) + (rows - 1) * gap + 2 * tray };
}

export const leastPlace = ({ width, height, scale }: Pick<StageWish, 'width' | 'height' | 'scale'>) => (Math.min(width, height) < PHONE ? LEAST.phone : LEAST.tablet * scale);

export function planStage({ width, height, scale, mode, mazes, playing }: StageWish): StagePlan {
  const least = leastPlace({ width, height, scale });

  const fitWith = (index: number, size: number): StagePlan => {
    let best: StagePlan | null = null;
    for (const isTurned of [false, true]) {
      for (const isBelow of mode === 'see' ? [false] : [false, true]) {
        const view = viewOf(mazes[index], isTurned);
        const [cols, rows] = [view.cols + RIM.side * 2, view.rows + RIM.top + RIM.bottom];
        const buttons = mode === 'see' ? null : buttonRoom(mode, size, isBelow);
        const between = buttons ? size * 0.2 : 0;
        const room = { width: width - (buttons && !isBelow ? buttons.width + between : 0), height: height - (buttons && isBelow ? buttons.height + between : 0) };
        const isTooBig = buttons !== null && (buttons.width > width || buttons.height > height);
        const place = isTooBig ? 0 : Math.min(MOST, room.width / cols, room.height / rows);
        if (best && place < best.place * (isTurned === best.isTurned ? 1 : WORTH)) continue;
        // The board and the buttons stand in the middle together.
        const [w, h] = [cols * place, rows * place];
        const [left, top] = [(room.width - w) / 2, (room.height - h) / 2];
        const board = { x: left, y: top, width: w, height: h };
        best = {
          index, view, isTurned, place, board,
          buttons: buttons && {
            ...buttons,
            size,
            isRow: isBelow,
            x: isBelow ? (width - buttons.width) / 2 : left + w + between,
            y: isBelow ? top + h + between : (height - buttons.height) / 2,
          },
        };
      }
    }
    return best!;
  };

  const most = Math.max(BUTTON.least, Math.min(BUTTON.most, Math.min(width, height) * BUTTON.share) * scale);
  /** The buttons grow as long as the maze hardly loses anything. */
  const fit = (index: number): StagePlan => {
    let plan = fitWith(index, BUTTON.least);
    if (mode === 'see') return plan;
    const enough = Math.max(plan.place * (1 - TAKES), Math.min(plan.place, least));
    for (let size = BUTTON.least + 4; size <= most; size += 4) {
      const bigger = fitWith(index, size);
      if (bigger.place >= enough) plan = bigger;
    }
    return plan;
  };

  if (playing !== null) return fit(playing);
  // They come from the biggest to the smallest.
  const plans = mazes.map((_, index) => fit(index));
  return plans.find(({ place }) => place >= least) ?? plans.reduce((a, b) => (b.place > a.place ? b : a));
}
