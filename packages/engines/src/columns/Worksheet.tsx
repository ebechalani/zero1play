import type { CSSProperties } from 'react';
import { forLevel } from '@zero1/core';
import { WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { DigitLines, SIGNS } from './Digit.tsx';
import { moreSums, ownSums, type ColumnsConfig, type ColumnsRound } from './logic.ts';
import './paper.css';
import { headOf, paperSize, pitchOf, placeX, RESULT, SIDE, SIGN } from './room.ts';
import { PAPER } from './strings.ts';
import { digitAt, freeCells, lengthOf, resultOf, type Cell, type Sum, type Way } from './sum.ts';

const widthOf = (sum: Sum) => Math.max(...sum.numbers.map(lengthOf), lengthOf(resultOf(sum)));

/** Twelve easy sums, nine or six longer ones, on squared paper with boxes for what is carried. */
export function Worksheet({ config, rounds, env, answers }: WorksheetProps<ColumnsConfig, ColumnsRound>) {
  const { t } = useLocale();
  const level = forLevel(config.levels, env.difficulty);
  if (rounds.length === 0) return null;
  const isOwn = ownSums(config).length > 0;
  const isLong = isOwn ? rounds.some((sum) => widthOf(sum) > 3 || sum.numbers.length > 2) : level.digits > 3 || level.three;
  // Small tens in front of the digits make a sum wide.
  const isWide = config.way === 'add' && (isOwn || (config.mode === 'minus' && level.carry && level.digits > 2));
  const across = isLong || isWide ? 2 : 3;
  const perPage = isLong ? 6 : isWide ? 8 : level.carry || isOwn ? 9 : 12;
  const sums: Sum[] = isOwn ? rounds : moreSums(config, level, env.difficulty, rounds[0].seed, perPage);
  const pages = Math.ceil(sums.length / perPage);
  const hasBoxes = level.carry || isOwn;
  // As large as the longest sum allows, in millimetres.
  const cell = Math.min(15, ...sums.map((sum) => {
    const { width, height } = paperSize(widthOf(sum), sum.numbers.length, hasBoxes, pitchOf(sum, config.way, hasBoxes));
    return Math.min((across === 2 ? 86 : 56.5) / width, 218 / (perPage / across) / height);
  }));
  const modes = new Set(sums.map(({ mode }) => mode));
  return Array.from({ length: pages }, (_, page) => (
    <WorksheetPage key={page} instruction={t(PAPER[modes.size === 1 ? sums[0].mode : 'mixed'])} page={page + 1} pages={pages}>
      <ol className="cs-sheet" dir="ltr" style={{ '--across': across, '--cell': `${cell}mm` } as CSSProperties}>
        {sums.slice(page * perPage, (page + 1) * perPage).map((sum, i) => (
          <li key={i}><PrintedSum sum={sum} way={config.way} hasBoxes={hasBoxes} answers={answers} /></li>
        ))}
      </ol>
    </WorksheetPage>
  ));
}

/** One sum. All measures are hundredths of a cell. */
function PrintedSum({ sum, way, hasBoxes, answers }: { sum: Sum; way: Way; hasBoxes: boolean; answers: boolean }) {
  const { mode, numbers } = sum;
  const cols = widthOf(sum);
  const isBeside = mode === 'minus' && way === 'add';
  const head = headOf(hasBoxes && !isBeside);
  const pitch = pitchOf(sum, way, hasBoxes);
  const { width } = paperSize(cols, numbers.length, false, pitch);
  const height = head + numbers.length + RESULT + 0.24;
  const xOf = (place: number) => placeX(cols, place, pitch);
  const shift = mode === 'minus' && hasBoxes && !isBeside ? 0.1 : 0;
  const cells = freeCells(sum, way).filter(({ needed }) => needed || hasBoxes);
  const boxOf = ({ kind, place }: Cell) =>
    kind === 'result' ? { x: xOf(place) + 0.06, y: head + numbers.length + 0.1, w: 0.88, h: 0.9 }
    : kind === 'ten' || kind === 'below' ? { x: xOf(place) - 0.38, y: head + 0.23 + (kind === 'below' ? 1 : 0), w: 0.4, h: 0.54 }
    : { x: xOf(place) + 0.24 + shift, y: head - 0.64, w: 0.52, h: 0.56 };
  /** Digits that gave a ten away. */
  const over = new Set(cells.filter(({ kind, value }) => kind === 'over' && value !== null).map(({ place }) => place));
  const lines = (length: number, from: number) => Array.from({ length: Math.floor((length - from) * 2) + 1 }, (_, i) => (from + i / 2) * 100);

  return (
    <svg viewBox={`0 0 ${width * 100} ${height * 100}`} className="cs-print" style={{ '--wide': width } as CSSProperties}>
      <rect x="1" y="1" width={width * 100 - 2} height={height * 100 - 2} rx="14" className="cs-print-edge" />
      <path className="cs-print-grid" d={`${lines(width, 0.2).map((x) => `M${x} 0V${height * 100}`).join('')}${lines(height, head % 0.5).map((y) => `M0 ${y}H${width * 100}`).join('')}`} />
      {numbers.map((number, row) =>
        Array.from({ length: lengthOf(number) }, (_, place) => <Written key={`${row}-${place}`} value={digitAt(number, place)} x={xOf(place) + shift} y={head + row} w={1} h={1} />),
      )}
      <Written sign={mode} x={SIDE - 0.04} y={head + numbers.length - 1} w={SIGN} h={1} />
      <path className="cs-print-line" d={`M${(SIDE - 0.1) * 100} ${(head + numbers.length) * 100}H${(width - SIDE + 0.1) * 100}`} />
      {cells.map((cell) => {
        const { x, y, w, h } = boxOf(cell);
        return (
          <g key={cell.id}>
            <rect x={x * 100} y={y * 100} width={w * 100} height={h * 100} rx={cell.kind === 'result' ? 16 : 11} className="cs-print-box" />
            {answers && cell.value !== null && (cell.needed || cell.value > 0 || cell.kind === 'over') && <Written value={cell.value} x={x} y={y} w={w} h={h} isAnswer />}
          </g>
        );
      })}
      {answers && [...over.keys()].map((place) => (
        <g key={place}>
          <path className="cs-print-strike" d={`M${(xOf(place) + shift + 0.24) * 100} ${(head + 0.78) * 100}L${(xOf(place) + shift + 0.76) * 100} ${(head + 0.2) * 100}`} />
          {/* A zero that gave one away is a nine already. */}
          {!(digitAt(numbers[0], place - 1) === 0 && over.has(place - 1)) && (
            <Written value={1} x={over.has(place - 1) ? xOf(place - 1) + 0.06 : xOf(place - 1) - 0.12} y={over.has(place - 1) ? head - 0.64 : head + 0.22} w={0.3} h={0.56} isAnswer />
          )}
        </g>
      ))}
    </svg>
  );
}

function Written({ value, sign, x, y, w, h, isAnswer }: { value?: number; sign?: keyof typeof SIGNS; x: number; y: number; w: number; h: number; isAnswer?: boolean }) {
  const scale = (h * 100 * 0.74) / 96;
  return (
    <g transform={`translate(${(x + w / 2) * 100 - 32 * scale} ${(y + h / 2) * 100 - 48 * scale}) scale(${scale})`} className="cs-print-digit" data-answer={isAnswer || undefined}>
      {sign ? <path d={SIGNS[sign]} /> : <DigitLines value={value!} />}
    </g>
  );
}
