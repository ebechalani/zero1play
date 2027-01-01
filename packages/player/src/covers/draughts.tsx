import { Art, roundRect } from '@zero1/art';
import { CROWNS, DISCS, TOWERS } from '@zero1/engines/draughts/drawings.ts';
import type { Side } from '@zero1/engines/kit/match/rules.ts';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

/** A corner of the board, so near that only a few squares are seen. `x` and `y` are its upper left corner. */
function board(a: Art, x: number, y: number, size: number, cols: number, rows: number) {
  a.shadow(x + (cols * size) / 2, y + rows * size + 7, cols * size * 0.58, 6, 0.32);
  a.pill(x - 4, y - 4, cols * size + 8, rows * size + 11, { light: '#FFE9C2', base: '#F2C078', deep: '#B87838', shade: '#8E5A34' }, { r: 7, gloss: false, shade: 0.04 });
  a.flat(`M${x} ${y}h${cols * size}v${rows * size}h${-cols * size}Z`, a.linear([[0, '#FFFAF0'], [1, '#F3E6D3']], 45));
  const dark = a.linear([[0, '#4D4391'], [1, '#6358AD']], 45);
  for (let row = 0; row < rows; row++) {
    for (let col = row % 2; col < cols; col += 2) a.flat(roundRect(x + col * size + 0.3, y + row * size + 0.3, size - 0.6, size - 0.6, size * 0.13), dark);
  }
}
/** A piece with its middle on a point. */
function piece(a: Art, side: Side, isKing: boolean, x: number, y: number, size: number, tilt = 0) {
  a.dot(x + size * 0.04, y + size * 0.12, size * 0.44, size * 0.43, '#1E1657', 0.38);
  const place = (svg: string, by: number, up: number) => a.raw(`<g transform="translate(${x - (size * by) / 2} ${y - size / 2 - size * up}) rotate(${tilt} ${(size * by) / 2} ${(size * by) / 2}) scale(${(size * by) / 120})">${svg}</g>`);
  if (!isKing) return place(DISCS[side], 1, 0);
  place(TOWERS[side], 1, 0);
  place(CROWNS[side], 0.88, 0);
}
/** The way of a hop, and where it ends. */
const arc = (a: Art, d: string) => a.line(d, '#E8780F', 5.6).line(d, '#FFE58F', 3.2);
const head = (a: Art, x: number, y: number, turn: number) => a.group(`rotate(${turn} ${x} ${y})`, () => a.solid(`M${x - 8} ${y - 9}L${x + 7} ${y}L${x - 8} ${y + 9}Z`, { light: '#FFF3B0', base: '#FFC933', deep: '#E8780F', shade: '#B4540B' }, { shade: 0.08 }));

const COVERS: Record<string, (a: Art) => void> = {
  /** One hop over the other piece. */
  simple(a) {
    board(a, 12, 8, 24, 4, 3);
    piece(a, 1, false, 96, 44, 23);
    piece(a, 1, false, 48, 45, 25);
    arc(a, 'M25 58C24 22 46 12 66 21');
    head(a, 69, 22, 22);
    piece(a, 0, false, 25, 65, 33, -8);
  },
  /** Kings that look far. */
  flying(a) {
    board(a, 12, 8, 24, 4, 3);
    piece(a, 1, false, 72, 20, 22);
    piece(a, 0, false, 24, 68, 22);
    piece(a, 0, true, 47, 44, 46, -6);
    piece(a, 1, true, 91, 46, 36, 8);
  },
  /** Three in one go. */
  puzzle(a) {
    board(a, -4, 0, 16, 8, 5);
    for (const x of [36, 68, 100]) piece(a, 1, false, x, 41, 17);
    arc(a, 'M20 54Q26 23 51 23Q79 22 84 55Q88 24 105 22');
    head(a, 109, 22, -8);
    piece(a, 0, false, 20, 56, 26);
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

/** The piece that hops with its first hops, and both kings. */
const LOOKS = { simple: { x: 43, y: 45, width: 78 }, flying: { x: 62, y: 42, width: 84 }, puzzle: { x: 50, y: 42, width: 86 } };

function Cover({ config }: CoverProps) {
  const kind = config.mode === 'puzzle' ? 'puzzle' : config.rules === 'flying' ? 'flying' : 'simple';
  return (
    <Look {...LOOKS[kind]}>
      <Scene>
        <g dangerouslySetInnerHTML={{ __html: drawingOf(kind) }} />
      </Scene>
    </Look>
  );
}

export const cover: EngineCover = { icon: 'draughts', Cover };
