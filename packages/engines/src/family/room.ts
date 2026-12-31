// How the stage is divided: a tree as big as possible, the question, and words to choose from. Pure.
import { BIGGEST, faceFor, ROW, type Seats } from './layout.ts';

export interface Box {
  width: number;
  height: number;
}
export interface Room {
  /** The question and the words stand beside the tree. */
  isBeside: boolean;
  gap: number;
  /** The whole crown, and how much of it is leaves around the people. */
  crown: Box;
  leaves: number;
  trunk: number;
  board: Box;
  /** One word. */
  word: Box;
  cols: number;
  face: number;
}

const within = (low: number, value: number, high: number) => Math.max(low, Math.min(high, value));

export function divide({ width, height }: Box, seats: Seats, words: number, wished = 1): Room {
  // On a small screen the faces need the room more than the words do.
  const scale = Math.min(width, height) < 420 ? Math.min(wished, 1.1) : wished;
  const small = Math.min(width, height);
  const gap = within(6, small * 0.02, 16);
  const rooms = [false, true].map((isBeside): Room => {
    const board = { width: 0, height: 0 };
    const word = { width: 0, height: 0 };
    let cols = 1;
    const tree = { width, height };
    if (isBeside) {
      board.width = Math.round(within(150, width * 0.27 * Math.min(scale, 1.2), 340 * scale));
      tree.width = width - board.width - gap;
      if (words > 0) {
        board.height = Math.round(within(62, height * 0.3, board.width * 0.72));
        const free = height - board.height - gap * words;
        cols = free / words < 44 ? 2 : 1;
        const rows = Math.ceil(words / cols);
        word.width = Math.floor((board.width - gap * (cols - 1)) / cols);
        word.height = Math.floor(Math.min(96 * scale, (height - board.height - gap * rows) / rows));
      } else board.height = Math.round(Math.min(height * 0.72, board.width * 0.95));
    } else {
      board.width = Math.round(Math.min(width, 640 * scale));
      board.height = Math.round(within(46, height * 0.115 * scale, 84 * scale));
      tree.height = height - board.height - gap;
      if (words > 0) {
        cols = width / words < 100 ? 2 : words;
        const rows = Math.ceil(words / cols);
        word.width = Math.floor(Math.min(300 * scale, (width - gap * (cols - 1)) / cols));
        word.height = Math.round(within(rows > 1 ? 44 : 54, height * 0.13 * scale, rows > 1 && height < 400 ? 44 : 92 * scale) / (rows > 1 && height > 600 ? 1.2 : 1));
        tree.height -= rows * (word.height + gap);
      }
    }
    const inner = Math.min(tree.width, tree.height);
    const leaves = within(5, inner * 0.055, 34);
    const trunk = tree.height > 330 ? Math.min(40, tree.height * 0.07) : 0;
    const crown = { width: tree.width, height: tree.height - trunk };
    const people = { width: crown.width - leaves * 1.4, height: crown.height - leaves * 1.7 };
    // Few people do not need a crown as wide as the screen.
    const face = Math.min(faceFor(seats, people), BIGGEST * scale);
    crown.width = Math.min(crown.width, Math.max(crown.height * 0.95, seats.cols * face * 1.62 + leaves * 2));
    // On a high screen the crown is not higher than the family needs.
    crown.height = Math.min(crown.height, face * ((seats.rows - 1) * ROW + 1.5) + leaves * 2);
    return { isBeside, gap, crown, leaves, trunk, board, word, cols, face };
  });
  const [below, beside] = rooms as [Room, Room];
  return beside.face > below.face || (beside.face === below.face && width > height * 1.3) ? beside : below;
}
