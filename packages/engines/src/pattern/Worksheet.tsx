import { ExercisePages, PictureBox, TickCircle, useWorksheet, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ARROW, shapeString, wholeString } from './layout.ts';
import type { PatternConfig, PatternRound } from './logic.ts';
import './pattern.css';
import { PAPER } from './strings.ts';

/** More than six beads hang in two rows, so that the rings are big enough to draw something into them. */
const rowsFor = ({ cells }: Pick<PatternRound, 'cells'>) => (cells.length > 6 ? 2 : 1);
const PER_PAGE = { 1: 4, 2: 3 };
/** Millimetres: the room for a string, and for each picture below it with the circle and the space beside it. */
const WIDTH = 165;
const HEIGHT = { 1: 25, 2: 45 };
const CHOICE = { 1: 18, 2: 15 };
const BESIDE = 17.5;

/** Strings of beads with empty rings, and below each of them what may belong there. */
export function Worksheet({ config, rounds, env }: WorksheetProps<PatternConfig, PatternRound>) {
  const { t, n } = useLocale();
  const isNext = config.mode === 'continue';
  const hasOneGap = rounds.every(({ gaps }) => gaps.length === 1);
  const rows = rounds.some((round) => rowsFor(round) === 2) ? 2 : 1;
  const todo = hasOneGap ? (isNext ? PAPER.tickNext : PAPER.tickMissing) : isNext ? PAPER.drawNext : PAPER.drawMissing;
  return (
    <ExercisePages items={rounds} perPage={PER_PAGE[rows]} instruction={t(todo)}>
      {({ cells, gaps, choiceIds }) => (
        <div className="pattern-paper">
          <PaperString cells={cells} gaps={gaps} env={env} />
          <ul className="pattern-paper-choices">
            {choiceIds.map((id, i) => (
              <li key={id}>
                {hasOneGap ? <TickCircle right={id === cells[gaps[0]]} /> : <b>{n(i + 1)}</b>}
                <PictureBox resource={env.resource(id)} size={Math.min(CHOICE[rows], WIDTH / choiceIds.length - BESIDE)} plain />
              </li>
            ))}
          </ul>
        </div>
      )}
    </ExercisePages>
  );
}

function PaperString({ cells, gaps, env }: Pick<PatternRound, 'cells' | 'gaps'> & Pick<WorksheetProps, 'env'>) {
  const { answers } = useWorksheet();
  const rows = rowsFor({ cells });
  const shapeFor = (bead: number) => shapeString({ cells: cells.length, rows, bead, isRtl: env.dir === 'rtl' });
  const unit = shapeFor(1);
  const bead = Math.min(WIDTH / unit.width, HEIGHT[rows] / unit.height);
  const shape = shapeFor(bead);
  const { width, height, spots, start, end, joints } = shape;
  return (
    <div className="pattern-paper-string" style={{ width: `${width}mm`, height: `${height}mm` }}>
      {/* Fills of a drawing are always printed, but backgrounds are not. */}
      <svg viewBox={`0 0 ${width} ${height}`} aria-hidden>
        <path d={wholeString(shape)} />
        {/* As on the screen it begins with a Zero and ends with a One, and small beads show the way. */}
        <circle cx={start.x} cy={start.y} r="2.2" className="pattern-paper-small" />
        <rect x="-2.8" y="-1.4" width="5.6" height="2.8" rx="1.4" transform={`translate(${end.x} ${end.y}) rotate(${end.angle})`} className="pattern-paper-small" />
        {joints.map(({ x, y, angle }, index) => (
          <g key={index} transform={`translate(${x} ${y}) rotate(${angle}) scale(${bead * 0.085})`}>
            <circle r="1" className="pattern-paper-small" />
            <path d={ARROW} className="pattern-paper-arrow" />
          </g>
        ))}
        {spots.map(({ x, y }, index) => (
          <g key={index}>
            <circle cx={x} cy={y} r={bead / 2} className={gaps.includes(index) ? 'pattern-paper-ring' : undefined} />
            {gaps.includes(index) && <circle cx={x} cy={y} r={bead * 0.42} />}
          </g>
        ))}
      </svg>
      {cells.map((id, index) => {
        const { x, y } = spots[index];
        if (gaps.includes(index) && !answers) return null;
        const size = bead * (gaps.includes(index) ? 0.68 : 0.8);
        return <PictureBox key={index} resource={env.resource(id)} size={size} plain style={{ left: `${x - size / 2}mm`, top: `${y - size / 2}mm` }} />;
      })}
    </div>
  );
}
