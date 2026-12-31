import type { CSSProperties } from 'react';
import { createRng } from '@zero1/core';
import { WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { OPERATION_SIGNS } from './Board.tsx';
import type { SudokuConfig, SudokuRound } from './logic.ts';
import { makePuzzle } from './make.ts';
import './paper.css';
import { Shape, Sign } from './Sign.tsx';
import { PAPER } from './strings.ts';
import { BLOCKS, type Puzzle } from './think.ts';

type Sheet = Pick<SudokuRound, 'puzzle' | 'signs' | 'items'>;

/** How many share a page, how many stand beside each other, and the side of the board in millimetres. */
const layoutOf = (size: number, hasSigns: boolean) =>
  size > 6 ? { perPage: 2, across: 1, side: 100 } : size > 4 ? { perPage: 4, across: 2, side: 80 } : { perPage: 6, across: 2, side: hasSigns ? 56 : 64 };

/** The puzzles of the game, and enough others of the same kind to fill every page. */
function sheetsOf(rounds: SudokuRound[]): Sheet[][] {
  const sizes = [...new Set(rounds.map(({ puzzle }) => puzzle.size))];
  return sizes.flatMap((size) => {
    const mine = rounds.filter(({ puzzle }) => puzzle.size === size);
    const { perPage } = layoutOf(size, false);
    const pages = Math.ceil(mine.length / perPage);
    const all = Array.from({ length: pages * perPage }, (_, i): Sheet => {
      const round = mine[i % mine.length];
      return i < mine.length ? round : { ...round, puzzle: makePuzzle(createRng(round.seed + i), round.wish) };
    });
    return Array.from({ length: pages }, (_, page) => all.slice(page * perPage, (page + 1) * perPage));
  });
}

/** Two to six puzzles on a page, and what is left to put in. */
export function Worksheet({ config, rounds, env, answers }: WorksheetProps<SudokuConfig, SudokuRound>) {
  const { t, n } = useLocale();
  const pages = sheetsOf(rounds);
  const hasOnlySums = rounds.every(({ puzzle }) => puzzle.cages.every(({ operation }) => operation === 'plus'));
  const instruction = t(config.cages ? PAPER[hasOnlySums ? 'sums' : 'secrets'] : PAPER[config.signs]);
  let number = 0;
  return pages.map((sheets, page) => {
    const hasSigns = sheets[0].signs !== 'numbers';
    const { across, side } = layoutOf(sheets[0].puzzle.size, hasSigns);
    return (
      <WorksheetPage key={page} instruction={instruction} page={page + 1} pages={pages.length}>
        <ol className="sd-sheet" style={{ '--across': across, '--side': `${side}mm` } as CSSProperties}>
          {sheets.map((sheet, i) => (
            <li key={i}>
              <b>{n((number += 1))}</b>
              <div>
                <PrintedBoard sheet={sheet} resource={env.resource} answers={answers} />
                {hasSigns && (
                  <p className="sd-legend" dir="ltr">
                    {Array.from({ length: sheet.puzzle.size }, (_, sign) => <span key={sign}><Printed sheet={sheet} sign={sign + 1} resource={env.resource} /></span>)}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </WorksheetPage>
    );
  });
}

type Resource = WorksheetProps['env']['resource'];

const Printed = ({ sheet, sign, resource }: { sheet: Sheet; sign: number; resource: Resource }) =>
  sheet.signs === 'shapes' ? <Shape sign={sign} isPaper /> : <Sign sign={sign} looks={sheet} resource={resource} />;

/** Lines between squares: thick around blocks and groups, thin inside. A square is 100 wide. */
function linesOf({ size, cages }: Puzzle): { thin: string; thick: string } {
  const [w, h] = cages.length === 0 ? (BLOCKS[size] ?? [size, size]) : [size, size];
  const groupOf = (cell: number) => cages.findIndex(({ cells }) => cells.includes(cell));
  const isSplit = (a: number, b: number) => cages.length > 0 && (groupOf(a) !== groupOf(b) || groupOf(a) < 0);
  const lines = { thin: '', thick: '' };
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const cell = row * size + col;
      if (col > 0) lines[col % w === 0 || isSplit(cell, cell - 1) ? 'thick' : 'thin'] += `M${col * 100} ${row * 100}v100`;
      if (row > 0) lines[row % h === 0 || isSplit(cell, cell - size) ? 'thick' : 'thin'] += `M${col * 100} ${row * 100}h100`;
    }
  }
  return lines;
}

function PrintedBoard({ sheet, resource, answers }: { sheet: Sheet; resource: Resource; answers: boolean }) {
  const { n } = useLocale();
  const { size, given, solution, cages } = sheet.puzzle;
  const { thin, thick } = linesOf(sheet.puzzle);
  const all = size * 100;
  return (
    <div className="sd-print" dir="ltr" style={{ '--size': size } as CSSProperties} data-signs={sheet.signs}>
      <svg viewBox={`-3 -3 ${all + 6} ${all + 6}`} aria-hidden="true">
        <path d={thin} className="sd-thin" />
        <path d={thick} className="sd-thick" />
        <rect width={all} height={all} rx="16" className="sd-thick" />
      </svg>
      {given.map((sign, cell) => (
        <span key={cell} data-answer={(!sign && answers) || undefined}>
          {(sign > 0 || answers) && <Printed sheet={sheet} sign={sign || solution[cell]} resource={resource} />}
        </span>
      ))}
      {cages.map(({ cells: [first], operation, total }) => (
        <small key={first} style={{ '--x': first % size, '--y': Math.floor(first / size) } as CSSProperties}>
          {n(total)} {OPERATION_SIGNS[operation]}
        </small>
      ))}
    </div>
  );
}
