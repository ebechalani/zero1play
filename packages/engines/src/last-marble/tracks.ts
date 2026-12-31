// Where the marbles lie. A long row winds like a snake, so that every marble stays big enough for a
// finger. The unit is the width of one marble with a little air.

export interface Spot {
  x: number;
  y: number;
}
export interface Track {
  /** From the inner end to the open one. Every row has as many. */
  spots: Spot[];
  /** Beside the board, where the marbles roll to. */
  exit: Spot;
}
export interface Board {
  width: number;
  height: number;
  tracks: Track[];
  /** Middle of the sign that says how many are left. Three short rows can be seen at one look. */
  sign: Spot | null;
}

const EDGE = 0.4;
/** The longest rows need every pixel of a small phone. */
const THIN_EDGE = 0.25;
/** From one line to the next: there is a little wall between two grooves. */
const LINE = 1.22;
const SIGN = 0.86;

function winding(count: number): Board {
  const cols = count <= 10 ? 5 : 6;
  const lines = Math.ceil(count / cols);
  const width = cols + 2 * EDGE;
  const spots = Array.from({ length: cols * lines }, (_, i): Spot => {
    const line = Math.floor(i / cols);
    const along = line % 2 === 0 ? i % cols : cols - 1 - (i % cols);
    return { x: EDGE + 0.5 + along, y: EDGE + SIGN + 0.5 + line * LINE };
  });
  const { y } = spots.at(-1)!;
  return { width, height: 2 * EDGE + SIGN + 1 + (lines - 1) * LINE, tracks: [{ spots, exit: { x: lines % 2 === 1 ? width + 0.8 : -0.8, y } }], sign: { x: width / 2, y: 0.62 } };
}

function parallel(rows: readonly number[]): Board {
  const cols = Math.max(...rows);
  const edge = cols > 7 ? THIN_EDGE : EDGE;
  const width = cols + 2 * edge;
  const tracks = rows.map((_, line): Track => {
    const y = EDGE + 0.5 + line * LINE;
    return { spots: Array.from({ length: cols }, (_, i) => ({ x: edge + 0.5 + i, y })), exit: { x: width + 0.8, y } };
  });
  return { width, height: 2 * EDGE + 1 + (rows.length - 1) * LINE, tracks, sign: null };
}

export const layBoard = (rows: readonly number[]): Board => (rows.length === 1 ? winding(rows[0]!) : parallel(rows));

/** The way of a marble out of its groove. */
export const wayOut = ({ spots, exit }: Track, from: number): Spot[] => [...spots.slice(from), exit];

/** Milliseconds until the next marble follows. */
export const FOLLOW = 130;
/** Milliseconds a marble needs for so many places. */
export const rollTime = (places: number) => Math.min(360 + 70 * places, 950);
/** Milliseconds until all marbles of a move are gone. `left` stay in the row. */
export const goneAfter = ({ spots }: Track, left: number, take: number) => FOLLOW * (take - 1) + rollTime(spots.length - left);
