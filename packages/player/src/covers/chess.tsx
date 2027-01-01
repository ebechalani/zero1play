import { Art } from '@zero1/art';
import { PIECES, STAR } from '@zero1/engines/chess/drawings.ts';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

/** A corner of the board, so near that only a few squares are seen. `x` and `y` are its upper left corner. */
function board(a: Art, x: number, y: number, size: number, cols: number, rows: number) {
  a.shadow(x + (cols * size) / 2, y + rows * size + 7, cols * size * 0.58, 6, 0.32);
  a.pill(x - 4, y - 4, cols * size + 8, rows * size + 10, { light: '#FFE9C2', base: '#EFB96C', deep: '#B87838', shade: '#8E5A34' }, { r: 6, gloss: false, shade: 0.04 });
  const [light, dark] = [a.linear([[0, '#E3F3CF'], [1, '#CFE8B4']], 45), a.linear([[0, '#83C072'], [1, '#6CAE5E']], 45)];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) a.flat(`M${x + col * size} ${y + row * size}h${size + 0.1}v${size + 0.1}h${-size - 0.1}Z`, (row + col) % 2 === 0 ? light : dark);
  }
}
/** A drawing of the chess set, standing with its foot on a point. */
const stand = (a: Art, svg: string, x: number, y: number, size: number, tilt = 0) => {
  a.shadow(x + size * 0.05, y - size * 0.05, size * 0.42, size * 0.11, 0.42, '#1B4A3C');
  a.raw(`<g transform="translate(${x - size / 2} ${y - size * 0.95}) rotate(${tilt} ${size / 2} ${size * 0.9}) scale(${size / 120})">${svg}</g>`);
};

const COVERS: Record<string, (a: Art) => void> = {
  /** The knight on its way to the stars: two squares ahead and one to the side. The rook waits for its turn. */
  meet(a) {
    board(a, 12, 8, 24, 4, 3);
    a.pill(12, 32, 24, 24, { light: '#FFF7C9', base: '#FFE07A', deep: '#FFD54A', shade: '#F08C1A' }, { r: 0.1, gloss: false, shade: 0 });
    for (const [x, y] of [[48, 44], [72, 44]]) a.ball(x!, y!, 3.4, 3.4, { light: '#FFFFFF', base: '#FFE58F', deep: '#F8B91F', shade: '#C9620F' }, { gloss: false });
    a.raw(`<g transform="translate(58 7) scale(.26)">${STAR}</g>`);
    a.raw(`<g transform="translate(61 55) scale(.22)">${STAR}</g>`);
    stand(a, PIECES.R!, 97, 54, 32);
    stand(a, PIECES.N!, 32, 60, 46);
  },
  /** Nose to nose. */
  pawns(a) {
    board(a, 12, 8, 24, 4, 3);
    stand(a, PIECES.p!, 84, 30, 30);
    stand(a, PIECES.p!, 60, 38, 34);
    stand(a, PIECES.P!, 36, 58, 40);
    stand(a, PIECES.P!, 72, 76, 48);
  },
  /** There is no way out for the king. */
  mate(a) {
    board(a, 12, 8, 24, 4, 3);
    a.dot(60, 41, 26, 26, '#FFFFFF').dot(60, 41, 23.5, 23.5, '#FF6B6B').dot(60, 41, 17, 17, '#FFFFFF').dot(60, 41, 11, 11, '#FF8F86');
    stand(a, PIECES.k!, 59, 61, 46, 9);
    stand(a, PIECES.R!, 25, 74, 34);
    stand(a, PIECES.Q!, 97, 76, 38);
  },
  /** Both kings with their people. */
  game(a) {
    board(a, 0, 12, 20, 6, 3);
    for (const [letter, x] of [['r', 20], ['q', 40], ['k', 62], ['b', 82], ['n', 101]] as const) stand(a, PIECES[letter]!, x, 34, 28);
    for (const [letter, x, size] of [['N', 33, 42], ['Q', 90, 42], ['K', 61, 52]] as const) stand(a, PIECES[letter]!, x, 76, size);
  },
};

const DRAWN = new Map<string, string>();
/** Drawn when somebody first looks at it. */
function drawingOf(mode: string): string {
  const known = DRAWN.get(mode);
  if (known) return known;
  const art = new Art(`cover-chess-${mode}`, 120, 80);
  (COVERS[mode] ?? COVERS.game!)(art);
  DRAWN.set(mode, art.inner());
  return DRAWN.get(mode)!;
}

/** The horse with a star, and all four pawns. */
const LOOKS: Record<string, { x: number; y: number; width: number }> = { meet: { x: 48, y: 38, width: 76 }, pawns: { x: 58, y: 40, width: 82 } };

const Cover = ({ config }: CoverProps) => (
  <Look {...LOOKS[config.mode]}>
    <Scene>
      <g dangerouslySetInnerHTML={{ __html: drawingOf(String(config.mode)) }} />
    </Scene>
  </Look>
);

export const cover: EngineCover = { icon: 'chess', Cover };
