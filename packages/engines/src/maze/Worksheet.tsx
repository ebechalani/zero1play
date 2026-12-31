import type { CSSProperties, ReactNode } from 'react';
import { Drawing, Icon } from '@zero1/art';
import { CharacterView, Picture, useWorksheet, WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { GOAL_PICTURES, itemPicture } from './drawings.ts';
import type { MazeConfig, MazeRound } from './logic.ts';
import { cornersOf, headingTo, placeAt, STEP_X, STEP_Y, turn, viewOf, wayTo, type Maze } from './maze.ts';
import './paper.css';
import { ORDERS, S } from './strings.ts';
import { wallLines } from './walls.ts';

/** Millimetres: what the mazes of a page share, and what a number and a row of circles take. */
const PAGE = { width: 178, height: 194, gap: 9, number: 12.5, circle: 10.5 } as const;
const LARGEST = 21;
/** A corridor has to be wide enough for a pencil. */
const NARROWEST = 9;

/** Mazes to draw in. Four small ones share a page, or two big ones. */
export function Worksheet({ config, rounds, env }: WorksheetProps<MazeConfig, MazeRound>) {
  const { t, n } = useLocale();
  const { answers } = useWorksheet();
  // A pencil does not turn around, so here the turns are written down, and nothing is to be collected.
  const isTurns = config.mode === 'turns';
  const mazes = rounds.map(({ mazes: [maze] }): Maze => (isTurns ? { ...maze, items: [] } : maze));
  const half = (PAGE.width - PAGE.gap) / 2;
  const isWide = mazes.some(({ cols }) => half / cols < NARROWEST);
  const pages = Math.ceil(mazes.length / (isWide ? 2 : 4));
  const share = Math.ceil(mazes.length / pages);
  const cols = isWide || share <= 2 ? 1 : 2;
  const rows = Math.ceil(share / cols);
  const hasItems = mazes.some(({ items }) => items.length > 0);
  // With more than one way nobody could say how many corners there are.
  const hasCircles = isTurns && mazes.every(({ ways }) => ways.reduce((sum, way) => sum + [1, 2, 4, 8].filter((bit) => way & bit).length, 0) === (ways.length - 1) * 2);
  const corners = mazes.map((maze) => cornersOf(maze, [maze.start, ...wayTo(maze, { place: maze.start })]));
  const width = cols === 1 ? PAGE.width - 2 * PAGE.number : half;
  const lines = hasCircles ? Math.ceil(Math.max(...corners.map(({ length }) => length)) / Math.floor(width / PAGE.circle)) : 0;
  const room = {
    width: width - 2,
    height: (PAGE.height - (rows - 1) * PAGE.gap) / rows - (cols === 1 ? 0 : PAGE.number) - (lines && lines * PAGE.circle + 4),
  };
  return Array.from({ length: pages }, (_, page) => (
    <WorksheetPage key={page} instruction={t(hasItems ? S.paperItems : hasCircles ? S.paperTurns : S.paper)} page={page + 1} pages={pages}>
      <ol className="mz-paper" data-single={cols === 1 || undefined}>
        {mazes.slice(page * share, (page + 1) * share).map((maze, i) => {
          const index = page * share + i;
          return (
            <li key={index}>
              {mazes.length > 1 && <b>{n(index + 1)}</b>}
              <PaperMaze round={rounds[index]} maze={maze} place={Math.min(LARGEST, room.width / maze.cols, room.height / maze.rows)} env={env} answers={answers} />
              {hasCircles && (
                <p className="mz-circles" dir="ltr" style={{ maxWidth: `${width}mm` }}>
                  {corners[index].map((corner, i) => (
                    <i key={i}>{answers && <Icon name={ORDERS[corner].icon} />}</i>
                  ))}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </WorksheetPage>
  ));
}

interface PaperMazeProps extends Pick<WorksheetProps, 'env' | 'answers'> {
  round: MazeRound;
  maze: Maze;
  /** Millimetres. */
  place: number;
}

/** Walls with two edges can be coloured in, and are seen on every printer. */
function PaperMaze({ round, maze, place, env, answers }: PaperMazeProps) {
  const walls = wallLines(maze, viewOf(maze, false)).map(({ x1, y1, x2, y2 }) => `M${x1 * 100} ${y1 * 100}L${x2 * 100} ${y2 * 100}`).join('');
  const thing = (key: string, at: number, size: number, picture: ReactNode) => {
    const { x, y } = placeAt(maze, at);
    return (
      <span key={key} style={{ left: `${((x + 0.5 - size / 2) / maze.cols) * 100}%`, top: `${((y + 0.5 - size / 2) / maze.rows) * 100}%`, width: `${(size / maze.cols) * 100}%`, height: `${(size / maze.rows) * 100}%` }}>
        {picture}
      </span>
    );
  };
  const picture = (id: string | null, own: string) => (id ? <Picture resource={env.resource(id)} alt="" still /> : <Drawing svg={own} />);
  return (
    <div className="mz-paper-maze" dir="ltr" style={{ width: `${maze.cols * place}mm`, height: `${maze.rows * place}mm` } as CSSProperties}>
      <svg viewBox={`0 0 ${maze.cols * 100} ${maze.rows * 100}`} aria-hidden="true">
        <path d={walls} data-edge />
        <path d={walls} />
        {answers && <path d={solutionLine(maze)} data-way />}
      </svg>
      {maze.items.map((item, i) => thing(`item${i}`, item, 0.5, picture(round.itemId, itemPicture(round.look, false))))}
      {thing('goal', maze.goal, 0.72, picture(round.goalId, GOAL_PICTURES[round.goal]))}
      {thing('friend', maze.start, 0.74, <CharacterView id={round.walkerId ?? 'one'} still />)}
    </div>
  );
}

/** Whoever collects things comes back the same way: the line keeps to its right, so that both ways can be seen. */
function solutionLine(maze: Maze): string {
  const beside = maze.items.length > 0 ? 13 : 0;
  const places = [maze.start, ...wayTo(maze, { place: maze.start })];
  const headings = places.slice(1).map((place, i) => headingTo(maze, places[i], place));
  const points = places.flatMap((place, i) => {
    const { x, y } = placeAt(maze, place);
    const at = (...sides: number[]) => `${x * 100 + 50 + sides.reduce((sum, side) => sum + STEP_X[side] * beside, 0)} ${y * 100 + 50 + sides.reduce((sum, side) => sum + STEP_Y[side] * beside, 0)}`;
    const [before, after] = [headings[i - 1] ?? headings[i], headings[i] ?? headings[i - 1]].map((heading) => turn(heading, 1));
    if (before === after) return [at(before)];
    return before === turn(after, 2) ? [at(before), at(after)] : [at(before, after)];
  });
  return `M${points.join('L')}`;
}
