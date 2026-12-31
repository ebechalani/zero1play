import type { CSSProperties } from 'react';
import { createRng } from '@zero1/core';
import { useWorksheet, WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale, useT } from '@zero1/i18n';
import { cellAspect, countOf } from './layout.ts';
import type { JigsawConfig, JigsawRound, PiecesRound } from './logic.ts';
import { PuzzlePicture } from './PuzzlePicture.tsx';
import { cutPicture, KNOB, outline } from './shapes.ts';
import { PAPER } from './strings.ts';

/** Millimetres, in CSS pixels. */
const MM = 96 / 25.4;
/** The room below the heading of a page. */
const [WIDTH, HEIGHT] = [178 * MM, 205 * MM];
/** Small hands cut along straight lines. Knobs come with the second level. */
const FEW = 6;

/** Two pages for each picture: one to cut out, and the frame in which the pieces are glued. */
export function Worksheet({ rounds, env }: WorksheetProps<JigsawConfig, JigsawRound>) {
  const puzzles = rounds.filter((round) => round.mode === 'pieces');
  return puzzles.map((round, i) => <Puzzle key={i} round={round} page={i * 2 + 1} pages={puzzles.length * 2} env={env} />);
}

function Puzzle({ round, page, pages, env }: { round: PiecesRound; page: number; pages: number; env: WorksheetProps['env'] }) {
  const t = useT();
  const { n } = useLocale();
  const { answers } = useWorksheet();
  const resource = env.resource(round.pictureId);
  const { cols, rows, seed } = round;
  const isStraight = countOf(round) <= FEW;
  const cellShape = cellAspect(round, resource?.kind === 'background');
  const aspect = (cols * cellShape) / rows;
  // The pieces need more room than the picture, because their knobs must not touch. They lie in as many columns as suit the page.
  const gap = isStraight ? 0.12 : KNOB * 2 + 0.04;
  /** The height of a piece when so many lie side by side. */
  const heightFor = (across: number) => Math.min(WIDTH / (across * (cellShape + gap)), HEIGHT / (Math.ceil(countOf(round) / across) * (1 + gap)), WIDTH / (cols * cellShape), 78 * MM);
  const across = [2, 3, 4, 5].reduce((best, next) => (heightFor(next) > heightFor(best) ? next : best));
  const unit = heightFor(across);
  const [height, width] = [Math.floor(unit), Math.floor(unit * cellShape)];
  const cut = cutPicture(seed, round);
  const path = (piece: number) => (isStraight ? `M0 0H${width}V${height}H0Z` : outline(cut, piece, width, height));
  const whole: CSSProperties = { width: width * cols, height: height * rows };
  const order = createRng(seed).shuffle(round.order);

  return (
    <>
      <WorksheetPage instruction={t(PAPER.cut)} page={page} pages={pages}>
        <div className="jig-sheet" dir="ltr" style={{ gridTemplateColumns: `repeat(${across}, ${width}px)`, gap: height * gap }}>
          {order.map((piece) => (
            <div key={piece} className="jig-cut" style={{ width, height }}>
              <div style={{ clipPath: `path("${path(piece)}")` }}>
                <div style={{ ...whole, left: -(piece % cols) * width, top: -Math.floor(piece / cols) * height }}>
                  <PuzzlePicture resource={resource} seed={seed} aspect={aspect} />
                </div>
              </div>
              <svg viewBox={`0 0 ${width} ${height}`} aria-hidden>
                <path d={path(piece)} />
              </svg>
              {answers && <b>{n(piece + 1)}</b>}
            </div>
          ))}
        </div>
      </WorksheetPage>
      <WorksheetPage instruction={t(PAPER.glue)} page={page + 1} pages={pages}>
        <div className="jig-sheet" dir="ltr">
          <div className="jig-paper-frame" style={whole}>
            {answers && <PuzzlePicture resource={resource} seed={seed} aspect={aspect} />}
            <svg viewBox={`0 0 ${width * cols} ${height * rows}`} aria-hidden>
              {round.order.map((piece) => (
                <path key={piece} d={path(piece)} transform={`translate(${(piece % cols) * width} ${Math.floor(piece / cols) * height})`} />
              ))}
            </svg>
            {answers && round.order.map((piece) => <b key={piece} style={{ left: (piece % cols) * width + 6, top: Math.floor(piece / cols) * height + 6 }}>{n(piece + 1)}</b>)}
          </div>
        </div>
      </WorksheetPage>
    </>
  );
}
