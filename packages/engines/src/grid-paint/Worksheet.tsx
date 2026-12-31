import { ExercisePages, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { designOf, type Design } from './design.ts';
import './paper.css';
import type { GridPaintConfig, GridPaintRound } from './logic.ts';
import { startingCells, type Cells } from './painting.ts';
import { dab, type PaintName } from './paints.ts';
import { PrintedPiece } from './Piece.tsx';
import { COLOUR_NAMES, S } from './strings.ts';

/** Millimetres that an exercise may use, with room for the names of the colours below it. */
const ROOM = { width: 164, between: 8, square: 18 } as const;
/** With so many on a page. */
const HEIGHT = { two: 92, three: 56 } as const;
const INSTRUCTIONS = { copy: S.copyOnPaper, mirror: S.mirrorOnPaper, mosaic: S.mosaicOnPaper, free: S.copyOnPaper };

/** Squared paper, with whatever is painted on it. */
function Sheet({ design: { cols, rows, kinds, axis }, cells, side }: { design: Design; cells: Cells; side: number }) {
  const [width, height] = [cols * 100, rows * 100];
  // The line of the mirror looks out at both ends.
  const line = axis === 'upright' ? `M${width / 2} -36V${height + 36}` : `M-36 ${height / 2}H${width + 36}`;
  return (
    <svg className="gp-paper" viewBox={`-40 -40 ${width + 80} ${height + 80}`} style={{ width: `${side * (cols + 0.8)}mm`, height: `${side * (rows + 0.8)}mm` }} aria-hidden="true">
      <rect width={width} height={height} fill="#fff" />
      {cells.map((kind, i) => kind > 0 && (
        <g key={i} transform={`translate(${(i % cols) * 100} ${Math.floor(i / cols) * 100})`}>
          <PrintedPiece kind={kinds[kind - 1]!} />
        </g>
      ))}
      <path d={[...Array.from({ length: cols + 1 }, (_, x) => `M${x * 100} 0V${height}`), ...Array.from({ length: rows + 1 }, (_, y) => `M0 ${y * 100}H${width}`)].join('')} stroke="#5e6ba3" strokeWidth="4" strokeLinecap="square" />
      {axis && <path d={line} stroke="#1e2a5a" strokeWidth="15" strokeLinecap="round" />}
    </svg>
  );
}

const Swatch = ({ paint }: { paint: PaintName }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <PrintedPiece kind={dab(paint)} />
    <rect x="3" y="3" width="94" height="94" fill="none" stroke="#1e2a5a" strokeWidth="6" />
  </svg>
);

function Exercise({ round, height, answers }: { round: GridPaintRound; height: number; answers: boolean }) {
  const { t } = useLocale();
  const design = designOf(round);
  const { cols, rows, axis, target, kinds } = design;
  const across = axis ? cols + 0.8 : 2 * (cols + 0.8);
  const side = Math.min(ROOM.square, (ROOM.width - (axis ? 0 : ROOM.between)) / across, height / (rows + 0.8));
  const paints = [...new Set(target.filter(Boolean).map((kind) => kinds[kind - 1]!.paint))];
  return (
    <div className="gp-exercise">
      {/* Whoever reads from the right finds the pattern there, as on the screen. The sheets themselves never turn round. */}
      <div>
        {!axis && <Sheet design={design} cells={target} side={side} />}
        <Sheet design={design} cells={answers ? target : startingCells(design)} side={side} />
      </div>
      <p>
        {paints.map((paint) => (
          <span key={paint}>
            <Swatch paint={paint} />
            {t(COLOUR_NAMES[paint])}
          </span>
        ))}
      </p>
    </div>
  );
}

export function Worksheet({ rounds, answers }: WorksheetProps<GridPaintConfig, GridPaintRound>) {
  const { t } = useLocale();
  const perPage = rounds.some(({ size }) => size === 'large') ? 2 : 3;
  // Four of them are shared out evenly over two pages.
  const isCrowded = rounds.length / Math.ceil(rounds.length / perPage) > 2;
  return (
    <ExercisePages items={rounds} perPage={perPage} instruction={t(INSTRUCTIONS[rounds[0]?.mode ?? 'copy'])}>
      {(round) => <Exercise round={round} height={isCrowded ? HEIGHT.three : HEIGHT.two} answers={answers} />}
    </ExercisePages>
  );
}
