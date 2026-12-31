import type { ReactNode } from 'react';
import { CutLine, ExercisePages, useWorksheet, WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { square } from './figures.ts';
import { formOf } from './forms.ts';
import { boxOf, polygonOf, type Box, type Polygon } from './geometry.ts';
import { rowsIn } from './layout.ts';
import type { TangramConfig, TangramRound } from './logic.ts';
import { placed, puzzleOf, type Place, type Puzzle } from './puzzle.ts';
import { linesIn } from './solve.ts';
import { PAPER } from './strings.ts';
import './tangram.css';

/** Millimetres: the room for one exercise when two share a page, and the most for one side of the small square. */
const ROOM = { width: 162, height: 94 } as const;
const LARGEST = 18;

export function Worksheet({ config, rounds }: WorksheetProps<TangramConfig, TangramRound>) {
  const puzzles = rounds.map(puzzleOf);
  return config.mode === 'first' ? <CutAndGlue puzzles={puzzles} /> : <Silhouettes puzzles={puzzles} />;
}

/** A drawing whose numbers are sides of the small square. Lines need some air around it. */
function Drawing({ box, unit, children }: { box: Box; unit: number; children: ReactNode }) {
  const air = 0.1;
  const [width, height] = [box.width + 2 * air, box.height + 2 * air];
  return (
    <svg className="tg-paper" style={{ width: `${width * unit}mm`, height: `${height * unit}mm` }} viewBox={`${box.left - air} ${box.top - air} ${width} ${height}`} aria-hidden="true">
      {children}
    </svg>
  );
}

const pathOf = (polygon: Polygon) => `M${polygon.map(({ x, y }) => `${x} ${y}`).join('L')}Z`;

/* ---------- The seven pieces ---------- */

/** All figures have the size of the pieces on the last page, so one set of scissors work is enough for all of them. */
function Silhouettes({ puzzles }: { puzzles: Puzzle[] }) {
  const { t } = useLocale();
  const { answers } = useWorksheet();
  const unit = Math.min(LARGEST, ...puzzles.map(({ box }) => Math.min(ROOM.width / (box.width + 0.2), ROOM.height / (box.height + 0.2))));
  const set = square().map(polygonOf);
  return (
    <>
      <ExercisePages items={puzzles} perPage={2} instruction={t(PAPER.lay)}>
        {({ box, places, lines }) => {
          const figure = places.map((place) => polygonOf(placed(place.piece, place)));
          const whole = figure.map(pathOf).join('');
          const shown = answers ? figure.map((_, i) => i) : lines;
          return (
            <Drawing box={box} unit={unit}>
              {/* The second drawing covers everything of the outline that runs between two pieces. */}
              <path className="tg-paper-outline" d={whole} />
              <path className="tg-paper-ground" d={whole} />
              <path className="tg-paper-line" d={linesIn(figure, shown).map(([a, b]) => `M${a.x} ${a.y}L${b.x} ${b.y}`).join('')} />
            </Drawing>
          );
        }}
      </ExercisePages>
      {!answers && (
        <WorksheetPage instruction={t(PAPER.cut)}>
          <CutLine />
          <div className="tg-paper-sets">
            {[0, 1].map((copy) => (
              <Drawing key={copy} box={boxOf(set.flat())} unit={unit}>
                {set.map((polygon, i) => (
                  <path key={i} className="tg-paper-cut" d={pathOf(polygon)} />
                ))}
              </Drawing>
            ))}
          </div>
        </WorksheetPage>
      )}
    </>
  );
}

/* ---------- Simple shapes ---------- */

const PICTURE_WIDTH = 78;

/** The picture on one side, its pieces on the other, to cut out and to glue. */
function CutAndGlue({ puzzles }: { puzzles: Puzzle[] }) {
  const { t } = useLocale();
  const { answers } = useWorksheet();
  const hasStrangers = puzzles.some(({ parts, places }) => parts.length > places.length);
  return (
    <ExercisePages items={puzzles} perPage={2} instruction={t(hasStrangers ? PAPER.glueSome : PAPER.glue)}>
      {({ box, places, parts }) => {
        const sizes = parts.map((part) => formOf(part.piece, part.start).box);
        const [width, height] = [ROOM.width - PICTURE_WIDTH - 6, ROOM.height];
        const unit = Math.min(LARGEST, PICTURE_WIDTH / (box.width + 0.2), height / (box.height + 0.2), rowsIn(sizes, width, height, 0.25).unit);
        const { spots } = rowsIn(sizes, width / unit, height / unit, 0.25);
        return (
          <div className="tg-paper-pair" dir="ltr">
            <Drawing box={box} unit={unit}>
              {places.map((place, i) => (
                <Shape key={i} place={place} isHidden={!answers} />
              ))}
            </Drawing>
            {!answers && (
              <Drawing box={{ left: 0, top: 0, width: width / unit, height: height / unit }} unit={unit}>
                {parts.map(({ id, piece }, i) => (
                  <path key={id} className="tg-paper-cut" d={formOf(piece, STILL).path} transform={`translate(${spots[i].x} ${spots[i].y})`} />
                ))}
              </Drawing>
            )}
          </div>
        );
      }}
    </ExercisePages>
  );
}
const STILL = { turn: 0, flip: false };

const Shape = ({ place, isHidden }: { place: Place; isHidden: boolean }) => (
  <path className={isHidden ? 'tg-paper-place' : 'tg-paper-cut'} d={formOf(place.piece, place).path} transform={`translate(${place.x} ${place.y})`} />
);
