import { Art } from '@zero1/art';
import { PIECES } from '@zero1/engines/kit/match/drawings.ts';
import { BOARDS, boardFor, type BoardName } from '@zero1/engines/mill/board.ts';
import { FINE, inlay, SAILS, WOOD } from '@zero1/engines/mill/drawings.ts';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

interface View {
  /** How far apart the places are, and where the first of them lies. */
  unit: number;
  x: number;
  y: number;
  piece: number;
  /** Side, column and row. */
  pieces: readonly (readonly [0 | 1, number, number])[];
  /** The line that has just been closed. */
  line: readonly [number, number, number, number];
}

const VIEWS: Record<BoardName, View> = {
  three: { unit: 25, x: 35, y: 14, piece: 0.74, pieces: [[0, 0, 0], [0, 1, 1], [0, 2, 2], [1, 1, 0], [1, 2, 0], [1, 0, 2]], line: [0, 0, 2, 2] },
  six: { unit: 14.6, x: 30.8, y: 10, piece: 0.86, pieces: [[1, 0, 0], [1, 0, 2], [1, 0, 4], [0, 1, 1], [0, 2, 0], [0, 4, 2], [1, 3, 3], [0, 3, 2]], line: [0, 0, 0, 4] },
  nine: { unit: 15.6, x: 13.2, y: -6.8, piece: 0.9, pieces: [[0, 1, 1], [0, 3, 1], [0, 5, 1], [1, 2, 3], [1, 1, 5], [1, 4, 2], [0, 5, 3], [1, 3, 4], [0, 0, 3]], line: [1, 1, 5, 1] },
};

function drawingOf(name: BoardName): string {
  const { unit, x, y, piece, pieces, line } = VIEWS[name];
  const board = boardFor(name);
  const a = new Art(`cover-mill-${name}`, 120, 80);
  const [rim, side] = [0.46 * unit, (board.span + 0.92) * unit];
  if (name !== 'nine') a.shadow(61, y - rim + side + 2, side * 0.56, 4.5, 0.3);
  a.pill(x - rim, y - rim + 2.4, side, side, { light: '#A9683A', base: '#9C5F33', deep: '#7F4A33', shade: '#57312B' }, { r: rim, gloss: false, shade: 0 });
  a.pill(x - rim, y - rim, side, side, WOOD, { r: rim, gloss: false, shade: 0.012 });
  a.group(`translate(${x} ${y}) scale(${unit / FINE})`, () => inlay(a, board, { rim: 0, piece }));
  const [x1, y1, x2, y2] = line;
  const d = `M${x + x1 * unit} ${y + y1 * unit}L${x + x2 * unit} ${y + y2 * unit}`;
  a.raw(`<path d="${d}" stroke="#FBBF24" stroke-width="${unit * 0.36}" stroke-linecap="round"/><path d="${d}" stroke="#FFF3B0" stroke-width="${unit * 0.17}" stroke-linecap="round"/>`);
  if (name !== 'three') {
    const size = unit * 1.16;
    a.raw(`<g transform="translate(${x + (board.span * unit - size) / 2} ${y + (board.span * unit - size) / 2}) scale(${size / 200})">${SAILS}</g>`);
  }
  for (const [kind, col, row] of pieces) {
    const [size, left, top] = [unit * piece, x + (col - piece / 2) * unit, y + (row - piece / 2) * unit];
    a.dot(left + size * 0.56, top + size * 0.62, size * (kind === 0 ? 0.48 : 0.32), size * 0.48, '#4A2A10', 0.4);
    a.raw(`<g transform="translate(${left} ${top}) scale(${size / 120})">${PIECES[kind]}</g>`);
  }
  return a.inner();
}

const DRAWN = new Map<BoardName, string>();
/** Drawn when somebody first looks at it. */
function coverOf(name: BoardName): string {
  const known = DRAWN.get(name) ?? drawingOf(name);
  DRAWN.set(name, known);
  return known;
}

function Cover({ config }: CoverProps) {
  const name = BOARDS.find((board) => board === config.levels?.[1]?.board) ?? 'three';
  return (
    <Look width={82}>
      <Scene>
        <g dangerouslySetInnerHTML={{ __html: coverOf(name) }} />
      </Scene>
    </Look>
  );
}

export const cover: EngineCover = { icon: 'mill', Cover };
