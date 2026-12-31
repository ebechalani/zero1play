import { CutLine, useWorksheet, WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { boardFor, type Board } from './board.ts';
import type { MillConfig, MillRound } from './logic.ts';
import './mill.css';
import { puzzlesFor } from './puzzles.ts';
import { EMPTY, millRules } from './rules.ts';
import { S } from './strings.ts';

/** Puzzles on a page. */
const PUZZLES = 6;

/** A ring, or a dark bar: clear without any colour. `r` is the circle around it, `isAnswer` is for the copy of the teacher. */
function PaperPiece({ x = 0, y = 0, r, side, isAnswer }: { x?: number; y?: number; r: number; side: number; isAnswer?: boolean }) {
  if (side === 1) return <rect x={x - r * 0.46} y={y - r * 0.88} width={r * 0.92} height={r * 1.76} rx={r * 0.46} fill="#1E2A5A" />;
  return <circle cx={x} cy={y} r={r * 0.68} fill="#fff" stroke={isAnswer ? '#E0455A' : '#1E2A5A'} strokeWidth={r * 0.38} strokeDasharray={isAnswer ? `${r * 0.36} ${r * 0.35}` : undefined} />;
}

function PaperBoard({ board, cells, answer }: { board: Board; cells?: string; answer?: number }) {
  const r = board.name === 'three' ? 0.27 : 0.34;
  return (
    <svg viewBox={`-.5 -.5 ${board.span + 1} ${board.span + 1}`} className="ml-paper-board" aria-hidden="true">
      <rect x="-.47" y="-.47" width={board.span + 0.94} height={board.span + 0.94} rx=".4" fill="none" stroke="#1E2A5A" strokeWidth=".03" />
      {board.lines.map((line) => {
        const [one, two] = [board.places[line[0]!]!, board.places[line.at(-1)!]!];
        return <line key={line.join()} x1={one.x} y1={one.y} x2={two.x} y2={two.y} stroke="#1E2A5A" strokeWidth=".06" />;
      })}
      {board.places.map(({ x, y }, at) => (
        <g key={at}>
          <circle cx={x} cy={y} r={r} fill="#fff" stroke="#1E2A5A" strokeWidth=".04" />
          {cells && cells[at] !== EMPTY && <PaperPiece x={x} y={y} r={r} side={Number(cells[at])} />}
          {at === answer && <PaperPiece x={x} y={y} r={r} side={0} isAnswer />}
        </g>
      ))}
    </svg>
  );
}

/** For every board of the game: one to play on, with pieces to cut out, and a page of puzzles. */
export function Worksheet({ rounds }: WorksheetProps<MillConfig, MillRound>) {
  const { t, n } = useLocale();
  const { answers } = useWorksheet();
  const boards = rounds.filter((round, i) => rounds.findIndex(({ board }) => board === round.board) === i);
  const pages = boards.length * 2;
  return boards.flatMap((round, i) => {
    const board = boardFor(round.board);
    const rules = [S.paperPut, S.paperSlide, round.board === 'three' ? S.paperLine : S.paperTake];
    return [
      <WorksheetPage key={`${round.board} play`} instruction={t(S.paper, { n: n(board.men) })} page={2 * i + 1} pages={pages}>
        <div className="ml-paper">
          <PaperBoard board={board} />
          <ol>
            {rules.map((rule) => (
              <li key={rule.id}>{t(rule)}</li>
            ))}
          </ol>
          <CutLine />
          {[0, 1].map((side) => (
            <div key={side} className="ml-paper-pieces">
              {Array.from({ length: board.men }, (_, piece) => (
                <svg key={piece} viewBox="-.4 -.4 .8 .8" aria-hidden="true">
                  <circle r=".385" fill="#fff" stroke="#8593C4" strokeWidth=".012" strokeDasharray=".04 .03" />
                  <PaperPiece r={0.33} side={side} />
                </svg>
              ))}
            </div>
          ))}
        </div>
      </WorksheetPage>,
      <WorksheetPage key={`${round.board} puzzles`} instruction={t(S.paperFind)} page={2 * i + 2} pages={pages}>
        <ol className="ml-puzzles">
          {puzzlesFor(millRules(board), round.seed, PUZZLES).map(({ cells, answer }, number) => (
            <li key={cells}>
              <b>{n(number + 1)}</b>
              <PaperBoard board={board} cells={cells} answer={answers ? answer : undefined} />
            </li>
          ))}
        </ol>
      </WorksheetPage>,
    ];
  });
}
