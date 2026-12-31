import type { CSSProperties, ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import { ExercisePages, PictureBox, useWorksheet, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import './crane.css';
import { POST } from './drawings.ts';
import type { CraneConfig, CraneRound } from './logic.ts';
import { PAPER } from './strings.ts';
import { spotOf } from './world.ts';

/** Millimetres: the room for one exercise, and the arrow between its two yards. */
const ROOM = { width: 166, heights: { 2: 98, 3: 62, 4: 44 }, arrow: 19 } as const;
const LARGEST = 27;

/** On paper the plan is there as well, and beside it an empty yard to draw into. */
export function Worksheet({ rounds, env }: WorksheetProps<CraneConfig, CraneRound>) {
  const { t } = useLocale();
  const { answers } = useWorksheet();
  const perPage = rounds.every(({ rows }) => rows < 3) ? 4 : rounds.length === 3 ? 3 : 2;
  return (
    <ExercisePages items={rounds} perPage={perPage} instruction={t(PAPER.draw)}>
      {(round) => {
        const cell = Math.min(LARGEST, (ROOM.width - ROOM.arrow) / 2 / round.cols, ROOM.heights[perPage] / round.rows);
        const things = round.things.map(({ id, goal }) => (
          <Cell key={id} round={round} place={goal} cell={cell}>
            <PictureBox resource={env.resource(id)} size={cell} plain />
          </Cell>
        ));
        return (
          <div className="cr-paper" dir="ltr">
            <Grid round={round} cell={cell} lines={round.lines}>
              {things}
            </Grid>
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <path d="M6 18H24V10Q24 6 28 9L43 22Q45 24 43 26L28 39Q24 42 24 38V30H6Q3 30 3 27V21Q3 18 6 18Z" />
            </svg>
            <Grid round={round} cell={cell} lines>
              {answers && things}
            </Grid>
          </div>
        );
      }}
    </ExercisePages>
  );
}

interface GridProps {
  round: CraneRound;
  cell: number;
  lines: boolean;
  children: ReactNode;
}

function Grid({ round, cell, lines, children }: GridProps) {
  const { cols, rows, posts } = round;
  const inner = (count: number) => Array.from({ length: count - 1 }, (_, i) => (i + 1) * cell);
  return (
    <div className="cr-paper-grid" style={{ width: `${cols * cell + 1.2}mm`, height: `${rows * cell + 1.2}mm` }}>
      {lines && inner(cols).map((x) => <i key={`x${x}`} className="cr-paper-line" style={{ left: `${x}mm`, top: 0, bottom: 0, width: '0.3mm' }} />)}
      {lines && inner(rows).map((y) => <i key={`y${y}`} className="cr-paper-line" style={{ top: `${y}mm`, left: 0, right: 0, height: '0.3mm' }} />)}
      {posts.map((place) => (
        <Cell key={place} round={round} place={place} cell={cell}>
          <Drawing svg={POST} />
        </Cell>
      ))}
      {children}
    </div>
  );
}

function Cell({ round, place, cell, children }: { round: CraneRound; place: number; cell: number; children: ReactNode }) {
  const { x, y } = spotOf(round, place);
  return (
    <span className="cr-paper-cell" style={{ left: `${x * cell}mm`, top: `${y * cell}mm`, width: `${cell}mm`, height: `${cell}mm` } as CSSProperties}>
      {children}
    </span>
  );
}
