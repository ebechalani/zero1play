// The board as a toy of warm wood: lines of light wood let into it, and round hollows for the pieces.
import { Art, draw, type Paint } from '@zero1/art';
import type { Board } from './board.ts';
import { LIP, LOOKS, widthOf } from './layout.ts';

/** Units of the drawing for one unit of the board. */
export const FINE = 100;
export const WOOD: Exclude<Paint, string> = { light: '#FFE3B3', base: '#EDB468', deep: '#CB8A43', shade: '#8E5A34' };

const at = (value: number, rim: number) => (value + rim) * FINE;

/** Lines and hollows. The cover draws them, too. */
export function inlay(a: Art, board: Board, { rim, piece }: { rim: number; piece: number }) {
  const ends = board.lines.map((line) => [board.places[line[0]!]!, board.places[line.at(-1)!]!] as const);
  const d = ends.map(([one, two]) => `M${at(one.x, rim)} ${at(one.y, rim)}L${at(two.x, rim)} ${at(two.y, rim)}`).join('');
  const thick = board.name === 'three' ? 9 : 11;
  const stroke = (color: string, width: number, move: number, opacity = 1) =>
    a.raw(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" transform="translate(${move} ${move})" opacity="${opacity}"/>`);
  stroke('#FFF1CF', thick + 5, 2.2, 0.75);
  stroke('#9A5F2E', thick + 5, -1, 0.9);
  stroke('#FFF3D8', thick, 0.6);
  const r = piece * FINE * 0.4;
  for (const place of board.places) {
    const [x, y] = [at(place.x, rim), at(place.y, rim)];
    a.dot(x + 2, y + 2.4, r + 7, r + 7, '#FFF1CF', 0.8);
    a.dot(x, y, r + 6, r + 6, '#FFF3D8');
    a.dot(x, y, r + 1.5, r + 1.5, '#8A5026');
    a.dot(x + r * 0.05, y + r * 0.08, r * 0.96, r * 0.94, a.radial([[0, '#D59A58'], [0.6, '#C08046'], [1, '#9A5F30']], 0.62, 0.68, 0.62));
    a.dot(x + r * 0.3, y + r * 0.42, r * 0.34, r * 0.2, '#FFE3B3', 0.35, -40);
  }
}

const GRAIN = [[0.13, 0.35, 0.5], [0.3, 0.1, 0.34], [0.46, 0.55, 0.36], [0.63, 0.2, 0.42], [0.8, 0.45, 0.4], [0.91, 0.12, 0.5]] as const;

export const boardDrawing = (board: Board): string => {
  const { rim } = LOOKS[board.name];
  const side = widthOf(board) * FINE;
  return draw(
    `mill-${board.name}`,
    (a) => {
      const round = rim * FINE * 1.05;
      a.pill(0, LIP * FINE, side, side, { light: '#A9683A', base: '#9C5F33', deep: '#7F4A33', shade: '#57312B' }, { r: round, gloss: false, shade: 0 });
      a.pill(0, 0, side, side, WOOD, {
        r: round, gloss: false, shade: 0.012,
        inside: (art) => {
          for (const [y, x, long] of GRAIN) {
            const [left, top] = [x * side, y * side];
            art.raw(`<path d="M${left} ${top}q${long * side * 0.3} ${side * 0.018} ${long * side * 0.5} 0t${long * side * 0.5} 0" fill="none" stroke="#C98A4B" stroke-width="${side * 0.006}" stroke-linecap="round" opacity=".3"/>`);
          }
          art.raw(`<rect x="3" y="3" width="${side - 6}" height="${side - 6}" rx="${round - 3}" fill="none" stroke="${art.linear([[0, '#FFFFFF', 0.95], [0.4, '#FFFFFF', 0.1], [1, '#8E5A34', 0.35]], 50)}" stroke-width="6"/>`);
        },
      });
      inlay(a, board, LOOKS[board.name]);
    },
    side,
    side + LIP * FINE,
  );
};

/** The four sails in the middle of the big boards. They turn when a mill is closed. */
export const SAILS = draw(
  'mill-sails',
  (a) => {
    for (const turn of [0, 90, 180, 270]) {
      a.group(`rotate(${turn} 100 100)`, () => {
        a.pill(96, 14, 8, 84, { light: '#C98A4B', base: '#A8693F', deep: '#7F4A33', shade: '#57312B' }, { gloss: false });
        a.pill(103, 14, 32, 62, { light: '#FFFFFF', base: '#FFF3DC', deep: '#F2CF9C', shade: '#D9AE7C' }, { r: 9, gloss: false, shade: 0.09 });
        for (const y of [30, 45, 60]) a.pill(106, y, 26, 3.4, { light: '#F2CF9C', base: '#E9BE84', deep: '#D9AE7C', shade: '#C98A4B' }, { gloss: false, shade: 0 });
      });
    }
    a.ball(100, 100, 15, 15, { light: '#FFB3A9', base: '#FF6B6B', deep: '#E0455A', shade: '#A92B55' });
  },
  200,
  200,
);

/** Covers the middle until the first piece is on the board. */
export const LID = draw(
  'mill-lid',
  (a) => {
    a.dot(63, 68, 52, 50, '#5A3214', 0.4);
    a.ball(60, 60, 51, 51, 'leaf', { gloss: false });
    a.dot(60, 60, 38, 38, '#2E9E5B', 0.35);
    a.ball(60, 55, 17, 17, { light: '#FFFFFF', base: '#FFF3DC', deep: '#F2CF9C', shade: '#D9AE7C' });
  },
  120,
  120,
);

/** Small wings, for pieces that may go anywhere. */
export const WINGS = draw(
  'mill-wings',
  (a) => {
    for (const side of [1, -1]) {
      a.group(side === 1 ? '' : 'translate(200 0) scale(-1 1)', () => {
        a.ball(160, 38, 34, 13, 'snow', { rotate: -28, gloss: false });
        a.ball(156, 54, 29, 11, 'snow', { rotate: -8, gloss: false });
        a.ball(150, 67, 21, 9, 'snow', { rotate: 12, gloss: false });
      });
    }
  },
  200,
  100,
);
