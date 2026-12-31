import { Drawing } from '@zero1/art';
import { useWorksheet, WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { EMPTY, letterOf } from './board.ts';
import { ROCK_CELL, STAR_CELL } from './Board.tsx';
import './chess.css';
import { PIECES, ROCK, STAR } from './drawings.ts';
import type { ChessConfig, ChessRound } from './logic.ts';
import { beginningOf, makeField, wayFrom } from './meet.ts';
import { readMove, readPosition } from './notation.ts';
import { PUZZLES } from './puzzles.ts';
import { S, TITLES } from './strings.ts';

/** Millimetres. */
const WIDTH = 80;
const PER_PAGE = 4;

interface Diagram {
  size: number;
  cells: string;
  /** The way through these places, for the copy with the answers. */
  way: number[];
  /** What stands above it: the name of the piece, and a circle for every move. */
  title: (typeof TITLES)['pawn'] | null;
}

function diagramOf(round: ChessRound): Diagram | null {
  if (round.mode === 'mate') {
    const [position, key] = PUZZLES[round.kind][round.puzzle]!;
    const { from, to } = readMove(key);
    return { size: 8, cells: readPosition(position).cells, way: [from, to], title: null };
  }
  if (round.mode !== 'meet') return null;
  const { field } = makeField(round);
  const cells = Array<string>(field.size ** 2).fill(EMPTY);
  field.rocks.forEach((at) => (cells[at] = ROCK_CELL));
  field.stars.forEach((at) => (cells[at] = STAR_CELL));
  field.guards.forEach(({ at, kind }) => (cells[at] = letterOf(kind, 1)));
  cells[field.start] = letterOf(field.piece, 0);
  return { size: field.size, cells: cells.join(''), way: [field.start, ...wayFrom(field, beginningOf(field))!], title: TITLES[field.piece] };
}

/** Positions to solve with a pencil, four on a page. */
export function Worksheet({ rounds }: WorksheetProps<ChessConfig, ChessRound>) {
  const { t, n } = useLocale();
  const { answers } = useWorksheet();
  const diagrams = rounds.flatMap((round) => diagramOf(round) ?? []);
  const pages = Math.ceil(diagrams.length / PER_PAGE);
  const [first] = rounds;
  const todo = first?.mode === 'mate' ? (first.kind === 'two' ? S.paperTwo : S.paperOne) : S.paperMeet;
  return Array.from({ length: pages }, (_, page) => (
    <WorksheetPage key={page} instruction={t(todo)} page={page + 1} pages={pages}>
      <ol className="ch-paper">
        {diagrams.slice(page * PER_PAGE, (page + 1) * PER_PAGE).map((diagram, i) => (
          <li key={i}>
            <div className="ch-paper-head">
              <b>{n(page * PER_PAGE + i + 1)}</b>
              {diagram.title && (
                <>
                  <span>{t(diagram.title)}</span>
                  <span>
                    {diagram.way.slice(1).map((_, step) => (
                      <i key={step} />
                    ))}
                  </span>
                </>
              )}
            </div>
            <PaperBoard {...diagram} answers={answers} />
          </li>
        ))}
      </ol>
    </WorksheetPage>
  ));
}

const SQUARE = 10;
/** Grey squares: white pieces and dark ones can be told apart on every printer. */
function PaperBoard({ size, cells, way, answers }: Diagram & { answers: boolean }) {
  const side = size * SQUARE;
  const middle = (at: number) => ({ x: ((at % size) + 0.5) * SQUARE, y: (Math.floor(at / size) + 0.5) * SQUARE });
  return (
    <div className="ch-paper-board" dir="ltr" style={{ width: `${WIDTH}mm`, height: `${WIDTH}mm` }}>
      <svg viewBox={`0 0 ${side} ${side}`} aria-hidden="true">
        {[...cells].map((_, at) => (
          <rect key={at} x={(at % size) * SQUARE} y={Math.floor(at / size) * SQUARE} width={SQUARE} height={SQUARE} fill={((at % size) + size - 1 - Math.floor(at / size)) % 2 === 0 ? '#B4BDCB' : '#E3E7EE'} />
        ))}
      </svg>
      {[...cells].map((cell, at) =>
        cell === EMPTY ? null : (
          <Drawing
            key={at}
            svg={cell === STAR_CELL ? STAR : cell === ROCK_CELL ? ROCK : PIECES[cell]!}
            style={{ left: `${((at % size) / size) * 100}%`, top: `${(Math.floor(at / size) / size) * 100}%`, width: `${100 / size}%`, height: `${100 / size}%` }}
          />
        ),
      )}
      {answers && (
        <svg viewBox={`0 0 ${side} ${side}`} aria-hidden="true">
          {way.slice(1).map((to, i) => {
            const [one, two] = [middle(way[i]!), middle(to)];
            const long = Math.hypot(two.x - one.x, two.y - one.y);
            const [ux, uy] = [(two.x - one.x) / long, (two.y - one.y) / long];
            const [x, y] = [two.x - ux * 1.5, two.y - uy * 1.5];
            const wing = (aside: number) => `${x - ux * 3 - uy * aside} ${y - uy * 3 + ux * aside}`;
            return <path key={i} d={`M${one.x + ux * 2} ${one.y + uy * 2}L${x} ${y}M${wing(1.9)}L${x} ${y}L${wing(-1.9)}`} />;
          })}
        </svg>
      )}
    </div>
  );
}
