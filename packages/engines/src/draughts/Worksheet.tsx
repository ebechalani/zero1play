import { useWorksheet, WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { colOf, EMPTY, rowOf, type Cells, type Size } from './board.ts';
import { Figure } from './BoardParts.tsx';
import './draughts.css';
import type { DraughtsConfig, DraughtsRound } from './logic.ts';
import { PUZZLES } from './puzzles.ts';
import { beginningWith, draughtsRules, type DraughtsMove } from './rules.ts';
import { answerOf, solutionOf } from './solve.ts';
import { S } from './strings.ts';

/** Millimetres. */
const WIDTH = 82;
const PER_PAGE = 4;

interface Diagram {
  size: Size;
  cells: Cells;
  /** All moves of the solution, those of the other side in between. */
  moves: DraughtsMove[];
}
function diagramOf(round: DraughtsRound): Diagram[] {
  if (round.mode !== 'puzzle') return [];
  const cells = PUZZLES[round.kind][round.puzzle]!;
  const size: Size = cells.length === 18 ? 6 : 8;
  const rules = draughtsRules({ size, form: 'simple', mustTake: true });
  const start = beginningWith(cells, 0);
  if (round.kind !== 'first') return [{ size, cells, moves: [solutionOf(rules, start, 1)!] }];
  const first = solutionOf(rules, start, 2)!;
  const given = rules.play(start, first);
  const answer = answerOf(rules, given)!;
  return [{ size, cells, moves: [first, answer, solutionOf(rules, rules.play(given, answer), 1)!] }];
}

/** Positions to solve with a pencil, four on a page. */
export function Worksheet({ rounds }: WorksheetProps<DraughtsConfig, DraughtsRound>) {
  const { t, n } = useLocale();
  const { answers } = useWorksheet();
  const diagrams = rounds.flatMap(diagramOf);
  const pages = Math.ceil(diagrams.length / PER_PAGE);
  const isFirst = rounds.some((round) => round.mode === 'puzzle' && round.kind === 'first');
  return Array.from({ length: pages }, (_, page) => (
    <WorksheetPage key={page} instruction={t(isFirst ? S.paperFirst : S.paper)} page={page + 1} pages={pages}>
      <ol className="dr-paper">
        {diagrams.slice(page * PER_PAGE, (page + 1) * PER_PAGE).map((diagram, i) => (
          <li key={i}>
            <b>{n(page * PER_PAGE + i + 1)}</b>
            <PaperBoard {...diagram} answers={answers} />
          </li>
        ))}
      </ol>
    </WorksheetPage>
  ));
}

const SQUARE = 10;
/** Grey squares: rings and bars can be told apart on every printer. */
function PaperBoard({ size, cells, moves, answers }: Diagram & { answers: boolean }) {
  const { n } = useLocale();
  const side = size * SQUARE;
  const middle = (at: number) => ({ x: (colOf(size, at) + 0.5) * SQUARE, y: (rowOf(size, at) + 0.5) * SQUARE });
  return (
    <div className="dr-paper-board" dir="ltr" style={{ width: `${WIDTH}mm`, height: `${WIDTH}mm` }}>
      <svg viewBox={`0 0 ${side} ${side}`} aria-hidden="true">
        {[...cells].map((_, at) => (
          <rect key={at} x={colOf(size, at) * SQUARE} y={rowOf(size, at) * SQUARE} width={SQUARE} height={SQUARE} fill="#C3CBDA" />
        ))}
      </svg>
      {[...cells].map((letter, at) =>
        letter === EMPTY ? null : (
          <span key={at} style={{ left: `${(colOf(size, at) / size) * 100}%`, top: `${(rowOf(size, at) / size) * 100}%`, width: `${100 / size}%`, height: `${100 / size}%` }}>
            <Figure letter={letter} />
          </span>
        ),
      )}
      {answers && (
        <svg viewBox={`0 0 ${side} ${side}`} aria-hidden="true">
          {moves.map(({ from, path }, order) => {
            const points = [from, ...path].map(middle);
            const [one, two] = points.slice(-2) as [{ x: number; y: number }, { x: number; y: number }];
            const long = Math.hypot(two.x - one.x, two.y - one.y);
            const [ux, uy] = [(two.x - one.x) / long, (two.y - one.y) / long];
            const wing = (aside: number) => `${two.x - ux * 3.2 - uy * aside} ${two.y - uy * 3.2 + ux * aside}`;
            return (
              <g key={order} data-other={order % 2 === 1 || undefined}>
                <path d={`M${points.map(({ x, y }) => `${x} ${y}`).join('L')}`} />
                <path data-tip="" d={`M${wing(2)}L${two.x} ${two.y}L${wing(-2)}`} />
              </g>
            );
          })}
          {moves.length > 1 &&
            moves.map(({ from, path }, order) => {
              const [one, two] = [middle(from), middle(path[0]!)];
              const [x, y] = [(one.x + two.x) / 2, (one.y + two.y) / 2];
              return (
                <g key={order}>
                  <circle cx={x} cy={y} r="2.5" fill="#fff" stroke="#1E2A5A" strokeWidth=".5" />
                  <text x={x} y={y + 1.35} fontSize="3.8" textAnchor="middle" fill="#1E2A5A">
                    {n(order + 1)}
                  </text>
                </g>
              );
            })}
        </svg>
      )}
    </div>
  );
}
