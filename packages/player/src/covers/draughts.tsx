import { Art } from '@zero1/art';
import { CROWNS, DISCS, TOWERS } from '@zero1/engines/draughts/drawings.ts';
import type { Side } from '@zero1/engines/kit/match/rules.ts';
import { Scene, type CoverProps, type EngineCover } from './parts.tsx';

/** A corner of the board, so near that only a few squares are seen. `x` and `y` are its upper left corner. */
function board(a: Art, x: number, y: number, size: number, cols: number, rows: number) {
  a.shadow(x + (cols * size) / 2, y + rows * size + 7, cols * size * 0.58, 6, 0.32);
  a.pill(x - 4, y - 4, cols * size + 8, rows * size + 11, { light: '#FFE9C2', base: '#F2C078', deep: '#B87838', shade: '#8E5A34' }, { r: 7, gloss: false, shade: 0.04 });
  a.flat(`M${x} ${y}h${cols * size}v${rows * size}h${-cols * size}Z`, a.linear([[0, '#FFFAF0'], [1, '#F3E6D3']], 45));
  const dark = a.linear([[0, '#4D4391'], [1, '#6358AD']], 45);
  for (let row = 0; row < rows; row++) {
    for (let col = row % 2; col < cols; col += 2) a.pill(x + col * size + 0.3, y + row * size + 0.3, size - 0.6, size - 0.6, dark, { r: size * 0.13, gloss: false, shade: 0 });
  }
}
/** A piece with its middle on a point. */
function piece(a: Art, side: Side, isKing: boolean, x: number, y: number, size: number, tilt = 0) {
  a.dot(x + size * 0.04, y + size * 0.12, size * 0.44, size * 0.43, '#1E1657', 0.38);
  const place = (svg: string, by: number, up: number) => a.raw(`<g transform="translate(${x - (size * by) / 2} ${y - size / 2 - size * up}) rotate(${tilt} ${(size * by) / 2} ${(size * by) / 2}) scale(${(size * by) / 120})">${svg}</g>`);
  if (!isKing) return place(DISCS[side], 1, 0);
  place(TOWERS[side], 1, 0);
  place(CROWNS[side], 0.78, 0.07);
}
/** The way of a hop. */
const arc = (a: Art, d: string) => a.line(d, '#E8780F', 5.4).line(d, '#FFE58F', 3);

const COVERS: Record<string, (a: Art) => void> = {
  /** In the middle of a hop. */
  simple(a) {
    board(a, 12, 8, 24, 4, 3);
    piece(a, 1, false, 60, 43, 23);
    piece(a, 1, false, 84, 19, 23);
    piece(a, 0, false, 24, 68, 23);
    arc(a, 'M36 63C36 24 58 10 77 33');
    piece(a, 0, false, 58, 17, 30, -14);
  },
  /** Kings that look far. */
  flying(a) {
    board(a, 12, 8, 24, 4, 3);
    piece(a, 1, false, 60, 20, 22);
    piece(a, 1, false, 96, 58, 22);
    piece(a, 0, true, 42, 47, 47, -6);
    piece(a, 1, true, 84, 44, 34, 8);
  },
  /** Three in one go. */
  puzzle(a) {
    board(a, 0, 0, 20, 6, 4);
    for (const [x, y] of [[30, 50], [50, 30], [70, 50]] as const) piece(a, 1, false, x, y, 19);
    arc(a, 'M12 66Q24 40 40 41Q50 10 62 32Q84 26 89 60');
    a.solid('M81 54L99 55L90 70Z', { light: '#FFE58F', base: '#FFC933', deep: '#E8780F', shade: '#B4540B' }, { shade: 0.1 });
    piece(a, 0, false, 13, 66, 25);
  },
};

const DRAWN = new Map<string, string>();
/** Drawn when somebody first looks at it. */
function drawingOf(kind: string): string {
  const known = DRAWN.get(kind);
  if (known) return known;
  const art = new Art(`cover-draughts-${kind}`, 120, 80);
  COVERS[kind]!(art);
  DRAWN.set(kind, art.inner());
  return DRAWN.get(kind)!;
}

const Cover = ({ config }: CoverProps) => (
  <Scene>
    <g dangerouslySetInnerHTML={{ __html: drawingOf(config.mode === 'puzzle' ? 'puzzle' : config.rules === 'flying' ? 'flying' : 'simple') }} />
  </Scene>
);

export const cover: EngineCover = { icon: 'draughts', Cover };
