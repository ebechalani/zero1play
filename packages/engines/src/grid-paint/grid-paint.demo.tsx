import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { Board } from './Board.tsx';
import { designOf, needsSigns } from './design.ts';
import './grid-paint.css';
import { gridPaint, type GridPaintRound, type Mode, type Size } from './logic.ts';
import { TO_COPY, TO_LAY, TO_MIRROR, TO_REFLECT } from './motifs.ts';
import { PaintBox } from './Piece.tsx';
import { view } from './view.ts';

const demo = (config: object, background = 'bg-beach') => () => <StageHarness view={view} logic={gridPaint} config={config} background={background} />;

export const Game = demo({});
export const Free = demo({ mode: 'free' });
export const Mirror = demo({ mode: 'mirror' });
export const Mosaic = demo({ mode: 'mosaic' });
export const Patterns = demo({ motifs: 'patterns' });
export const MirrorPatterns = demo({ mode: 'mirror', motifs: 'patterns' });
export const Quilts = demo({ mode: 'mosaic', motifs: 'patterns' });

/* ---------- Everything that is drawn or invented, at a glance ---------- */

const SIZES: Size[] = ['small', 'medium', 'large'];
const round = (mode: Mode, size: Size, motif: string | null, seed = 1, given: GridPaintRound['given'] = mode === 'mirror' ? 'left' : null): GridPaintRound => ({ mode, size, seed, motif, given, colours: SIZES.indexOf(size) + 2, mirrors: 0 });
const seeds = Array.from({ length: 12 }, (_, i) => i + 1);

const Gallery = ({ rounds, side = 150 }: { rounds: GridPaintRound[]; side?: number }) => (
  <div className="gp-stage" style={{ display: 'flex', flexWrap: 'wrap', gap: 14, padding: 14, background: '#8fc7ea' }}>
    <PaintBox />
    {rounds.map((one) => {
      const { cols, rows, kinds, target } = designOf(one);
      const cell = side / (Math.max(cols, rows) + 0.6);
      const size = { width: cell * (cols + 0.6), height: cell * (rows + 0.6) };
      return (
        <div key={JSON.stringify(one)} style={{ position: 'relative', ...size }}>
          <Board look="model" box={{ x: 0, y: 0, ...size }} cell={cell} cols={cols} cells={target} kinds={kinds} signs={needsSigns(kinds)} isDone={false} label="" strokes={{ locked: true, onDown: () => true, onEnter: () => {}, onAgain: () => {} }} />
        </div>
      );
    })}
  </div>
);
export const AllToCopy = () => <Gallery rounds={SIZES.flatMap((size) => TO_COPY[size].flat().map((id) => round('copy', size, id)))} />;
export const AllToMirror = () => <Gallery rounds={[...SIZES.flatMap((size) => TO_MIRROR[size].flat().map((id) => round('mirror', size, id))), ...TO_REFLECT.flat().map((id) => round('mirror', 'large', id, 1, 'top'))]} />;
export const AllMosaics = () => <Gallery rounds={SIZES.flatMap((size) => TO_LAY[size].map((id) => round('mosaic', size, id)))} side={210} />;
export const Invented = () => <Gallery rounds={(['copy', 'mirror', 'mosaic'] as const).flatMap((mode) => SIZES.flatMap((size) => seeds.map((seed) => round(mode, size, null, seed))))} side={110} />;
