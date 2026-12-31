// Room for everything: which letters, which cards, and whether the board stands above or beside them. Pure, so it can be tested.

/** The width of a text on one line, in the height of its letters. */
export type Measure = (text: string) => number;
export interface Box {
  width: number;
  height: number;
}

/** Texts are measured a little too narrow, because a browser rounds. */
const SPARE = 1.03;

/** How many lines a text needs, or Infinity when a word is wider than the room. */
export function linesIn(text: string, room: number, measure: Measure): number {
  const space = measure(' ');
  let [lines, used] = [1, 0];
  for (const word of text.split(/\s+/)) {
    const width = measure(word) * SPARE;
    if (width > room) return Infinity;
    if (used > 0 && used + space + width > room) [lines, used] = [lines + 1, width];
    else used += (used > 0 ? space : 0) + width;
  }
  return lines;
}

/** Sizes of letters that are tried, from big to small. */
const STEP = 0.95;
const SMALLEST = 9;

/** The biggest letters with which every one of these texts fits into the box. */
export function fontFor(texts: readonly string[], { width, height }: Box, line: number, max: number, measure: Measure): number {
  for (let size = max; size > SMALLEST; size *= STEP) {
    if (texts.every((text) => linesIn(text, width / size, measure) * size * line <= height)) return size;
  }
  return SMALLEST;
}

/** Between the board and everything else, and between answers. */
export const gapOf = ({ width, height }: Box) => Math.min(16, Math.max(9, Math.min(width, height) * 0.027));
/** The frame of the board, and its button. */
export const frameOf = ({ width, height }: Box) => Math.min(26, Math.max(13, Math.min(width, height) * 0.075));
export const buttonOf = ({ height }: Box) => Math.min(84, Math.max(56, height * 0.4));

/** The room for words on a board, beside its button and its picture. */
export function textRoom(board: Box, picture: number): Box {
  const frame = frameOf(board);
  const [width, height] = [board.width - 2 * frame, board.height - 2 * frame];
  return { width: Math.max(1, width - buttonOf(board) - 3.2 * frame - (picture > 0 ? picture + frame : 0)), height: Math.max(1, height - 0.7 * frame) };
}

/** A picture stands on the board only when the words keep more than half of it. */
function pictureOn(board: Box): number {
  const size = Math.min(board.height - 3 * frameOf(board), 190);
  return size >= 56 && size < board.width * 0.24 ? size : 0;
}

interface Halves {
  isBeside: boolean;
  board: Box;
  rest: Box;
}

/** The board above everything else, or beside it. */
function* halves({ width, height }: Box, shares: readonly number[]): Generator<Halves> {
  const gap = gapOf({ width, height });
  for (const share of shares) {
    yield { isBeside: false, board: { width, height: (height - gap) * share }, rest: { width, height: (height - gap) * (1 - share) } };
    yield { isBeside: true, board: { width: (width - gap) * share, height }, rest: { width: (width - gap) * (1 - share), height } };
  }
}
const SHARES = [0.26, 0.32, 0.38, 0.44, 0.5, 0.56];

/** Fingers need so much, even when there are many cards. */
const TOUCH = { width: 60, height: 50 };

/* ---------- A question with its answers ---------- */

export interface QuestionPlan {
  isBeside: boolean;
  board: Box;
  gap: number;
  /** Pixels. 0 when there is no room for one. */
  picture: number;
  font: number;
  cols: number;
  card: Box;
  answerFont: number;
  /** Width and height of the picture on an answer. */
  answerPicture: number;
}

interface QuestionWishes extends Box {
  question: string;
  answers: readonly string[];
  hasPicture: boolean;
  arePictures: boolean;
  line: number;
  scale: number;
  measure: Measure;
}

const BIGGEST = { question: 50, answer: 38, name: 30 };

/** No stage may be too small to draw. What does not fit reaches over the edge a little. */
const larger = <Wishes extends Box>(wishes: Wishes): Wishes => ({ ...wishes, width: Math.max(80, wishes.width * 1.2), height: Math.max(80, wishes.height * 1.2) });

export function planQuestion(wishes: QuestionWishes): QuestionPlan {
  const { width, height, question, answers, hasPicture, arePictures, line, scale, measure } = wishes;
  let best: QuestionPlan | null = null;
  let mark = -Infinity;
  const gap = gapOf({ width, height });
  for (const { isBeside, board, rest } of halves({ width, height }, SHARES)) {
    const picture = hasPicture ? pictureOn(board) : 0;
    const font = fontFor([question], textRoom(board, picture), line, BIGGEST.question * scale, measure);
    for (let cols = 1; cols <= answers.length; cols++) {
      // A last row with one card alone looks forgotten. Pictures may do it when they get bigger.
      const isAlone = cols > 1 && answers.length % cols === 1;
      if (isAlone && !arePictures) continue;
      const rows = Math.ceil(answers.length / cols);
      const cell = { width: Math.min((rest.width - (cols - 1) * gap) / cols, 620), height: (rest.height - (rows - 1) * gap) / rows };
      const card = arePictures ? pictureCard(cell) : { ...cell, height: Math.min(cell.height, 150 * scale) };
      if (card.width < 60 || card.height < 34) continue;
      const answerPicture = arePictures ? Math.min(card.width * 0.82, card.height * 0.66) : 0;
      const room = arePictures ? { width: card.width * 0.9, height: card.height * 0.96 - answerPicture } : answerRoom(card);
      const answerFont = fontFor(answers, room, arePictures && line < 1.5 ? 1.05 : line, (arePictures ? BIGGEST.name : BIGGEST.answer) * scale, measure);
      const size = arePictures ? Math.min(answerFont * 1.3, answerPicture / 5) : answerFont;
      const next = Math.min(font / 1.15, size) + 0.12 * (font + size) + (picture > 0 ? 1 : 0) - Math.max(0, TOUCH.height - card.height) - (isAlone ? 2.5 : 0);
      if (next <= mark) continue;
      mark = next;
      best = { isBeside, board, gap, picture, font, cols, card, answerFont, answerPicture };
    }
  }
  return best ? trim(best, question, line, measure) : planQuestion(larger(wishes));
}

/** Upright cards for pictures, never much wider than high. */
const pictureCard = ({ width, height }: Box): Box => {
  const side = Math.min(height, 330, width * 1.18);
  return { width: Math.min(width, side * 1.1), height: side };
};
export const badgeOf = (card: Box) => Math.min(58, Math.max(26, card.height * 0.5), card.width * 0.2);
const answerRoom = (card: Box): Box => {
  const badge = badgeOf(card);
  return { width: card.width - badge * 1.5 - card.height * 0.3 - 8, height: card.height * 0.8 };
};

/** A short question does not need a big empty board, and one line of an answer no high card. */
function trim(plan: QuestionPlan, question: string, line: number, measure: Measure): QuestionPlan {
  const frame = frameOf(plan.board);
  const lines = linesIn(question, textRoom(plan.board, plan.picture).width / plan.font, measure);
  const needed = Math.max(lines * plan.font * line * 1.25, plan.picture, buttonOf(plan.board)) + 3.2 * frame;
  const height = plan.isBeside ? Math.min(plan.board.height, needed * 1.7) : Math.min(plan.board.height, needed * 1.12);
  return { ...plan, board: { ...plan.board, height: Math.max(height, plan.picture + 3 * frame) } };
}

/* ---------- A sentence of cards ---------- */

export interface SentencePlan {
  isBeside: boolean;
  board: Box;
  font: number;
  wordFont: number;
  gap: number;
  /** Which words stand in which row. */
  rows: number[][];
  /** Width of every card, and the height of all. */
  widths: number[];
  cardHeight: number;
}

interface SentenceWishes extends Box {
  /** Everything the board may say in this round. */
  sayings: readonly string[];
  words: readonly string[];
  line: number;
  scale: number;
  measure: Measure;
  /** On a stage that is far too small, cards become lower than fingers like them. */
  touch?: number;
}

export function planSentence(wishes: SentenceWishes): SentencePlan {
  const { width, height, sayings, words, line, scale, measure, touch = TOUCH.height } = wishes;
  const ems = words.map(measure);
  let best: SentencePlan | null = null;
  let mark = -Infinity;
  for (const { isBeside, board, rest } of halves({ width, height }, SHARES)) {
    const room = textRoom(board, signOf(board));
    // The lower part of the board shows how many have been found.
    const font = fontFor(sayings, { ...room, height: room.height * 0.74 }, line, 54 * scale, measure);
    let fewest = Infinity;
    for (let wordFont = 80 * scale; wordFont > SMALLEST; wordFont *= STEP) {
      const widths = ems.map((em) => Math.max(TOUCH.width, em * wordFont * SPARE + 1.1 * wordFont));
      const cardHeight = Math.max(touch, wordFont * (line + 0.75));
      const gap = Math.max(8, wordFont * 0.32);
      const rows = rowsOf(widths, gap, rest.width);
      if (!rows || rows.length * cardHeight + (rows.length - 1) * gap > rest.height) continue;
      // Smaller cards are only worth a look when the sentence needs fewer rows with them.
      if (rows.length >= fewest) continue;
      fewest = rows.length;
      const next = Math.min(font, wordFont * 0.8, 40 * scale) + 0.12 * (font + wordFont) - 2.5 * rows.length;
      if (next > mark) [mark, best] = [next, { isBeside, board, font, wordFont, gap, rows, widths, cardHeight }];
    }
  }
  if (!best) return planSentence(touch > 30 ? { ...wishes, touch: 30 } : larger(wishes));
  return { ...best, board: trimSentence(best, sayings, line, measure) };
}

/** The sign of a class of words. */
export const signOf = (board: Box) => Math.min(130, Math.max(44, Math.min(board.height * 0.5, board.width * 0.2)));

/** The board is not much higher than its words, and not much wider than the sentence below it. */
function trimSentence({ isBeside, board, font, rows, widths, gap }: SentencePlan, sayings: readonly string[], line: number, measure: Measure): Box {
  const height = Math.min(board.height, Math.max(font * line * 2.6, 120) + 2.6 * frameOf(board));
  if (isBeside) return { width: board.width, height };
  const sentence = Math.max(...rows.map((row) => rowWidth(row, widths, gap)));
  const frame = frameOf({ width: board.width, height });
  const words = Math.max(...sayings.map((text) => measure(text) * font * 1.2)) + signOf(board) + buttonOf(board) + 8 * frame;
  return { width: Math.min(board.width, Math.max(sentence, words, 520)), height };
}

const rowWidth = (row: readonly number[], widths: readonly number[], gap: number) => row.reduce((sum, i) => sum + widths[i], (row.length - 1) * gap);

/** Breaks a sentence into as few rows as possible, all about as long, so that no word stands alone. Null when a card is too wide. */
export function rowsOf(widths: readonly number[], gap: number, room: number): number[][] | null {
  const all = widths.map((_, i) => i);
  const fill = (limit: number) => {
    const rows: number[][] = [[]];
    for (const i of all) {
      const row = rows.at(-1)!;
      if (row.length > 0 && rowWidth([...row, i], widths, gap) > limit) rows.push([i]);
      else row.push(i);
    }
    return rows;
  };
  if (Math.max(...widths) > room) return null;
  const { length } = fill(room);
  let best = fill(room);
  // The narrowest room that still needs no more rows.
  for (let limit = room; limit >= Math.max(...widths); limit -= 8) {
    const rows = fill(limit);
    if (rows.length > length) break;
    best = rows;
  }
  return best;
}

/* ---------- Windows in which words appear ---------- */

export interface WindowPlan {
  isBeside: boolean;
  board: Box;
  panel: Box;
  cols: number;
  window: Box;
  font: number;
  gap: number;
}

interface WindowWishes extends Box {
  words: readonly string[];
  direction: 'line' | 'column';
  line: number;
  scale: number;
  measure: Measure;
}

/** Letters that can be read at a glance. A column stays one column as long as they are this big. */
const GLANCE = 19;

export function planWindows({ width, height, words, direction, line, scale, measure }: WindowWishes): WindowPlan {
  const between = gapOf({ width, height });
  const widest = Math.max(...words.map(measure)) * SPARE;
  const plans = [false, true].flatMap((isBeside) => {
    const panel = isBeside
      ? { width: Math.min(440, Math.max(210, width * 0.4)), height }
      : { width, height: Math.min(230, Math.max(width < 520 ? 168 : 118, height * 0.31)) };
    const board = isBeside ? { width: width - between - panel.width, height } : { width, height: height - between - panel.height };
    const frame = frameOf(board);
    const inner = { width: board.width - 2.9 * frame, height: board.height - 2.9 * frame };
    const plan = (cols: number): WindowPlan => {
      const rows = Math.ceil(words.length / cols);
      // Everything is measured in letters: a window is 1.3 wider than its word, and the gap between two is 0.35.
      const font = Math.min(54 * scale, inner.width / (cols * (widest + 1.3) + (cols - 1) * 0.35), inner.height / (rows * (line + 0.55) + (rows - 1) * 0.35));
      const window = { width: Math.min(inner.width, font * (widest + 1.3)), height: font * (line + 0.55) };
      return { isBeside, board, panel, cols, font, gap: font * 0.35, window };
    };
    if (direction === 'column') {
      const one = plan(1);
      return one.font >= GLANCE ? [one] : [1, 2, 3].map(plan);
    }
    return Array.from({ length: Math.max(1, words.length - 1) }, (_, i) => plan(i + 2));
  });
  // With letters of the same size, longer lines look more like reading.
  const best = plans.reduce((best, one) => (one.font > best.font * 1.04 || (one.font > best.font * 0.96 && one.cols > best.cols && one.isBeside === best.isBeside) ? one : best));
  // One line of windows needs no big empty glass.
  const rows = Math.ceil(words.length / best.cols);
  const needed = rows * best.window.height + (rows - 1) * best.gap + 3.4 * frameOf(best.board) + 2.4 * best.font;
  return { ...best, board: { ...best.board, height: Math.min(best.board.height, needed) } };
}
