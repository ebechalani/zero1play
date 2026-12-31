import { WorksheetPage, ExercisePages, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ColorPicture } from './ColorPicture.tsx';
import { exampleOf } from './fields.ts';
import { halfAt, type Half } from './halves.ts';
import type { PaintConfig, PaintRound } from './logic.ts';
import './paint.css';
import { PICTURES } from './pictures/index.ts';
import { S } from './strings.ts';

/** A picture to colour in on every page, or half pictures that a mirror completes. */
export function Worksheet({ rounds, answers, env: { difficulty } }: WorksheetProps<PaintConfig, PaintRound>) {
  const { t } = useLocale();
  const pictures = rounds.filter((round) => round.mode === 'color-in');
  if (pictures.length > 0) {
    return pictures.map(({ picture: id }, i) => (
      <WorksheetPage key={i} instruction={t(S.colorPaper)} page={i + 1} pages={pictures.length}>
        <ColorPicture picture={PICTURES[id]} paints={answers ? exampleOf(PICTURES[id]) : new Map()} isPaper={!answers} className="pt-print" />
      </WorksheetPage>
    ));
  }
  const halves = rounds.flatMap((round) => (round.mode === 'mirror' ? round.halves : []));
  return (
    <ExercisePages items={halves} perPage={2} instruction={t(S.mirrorPaper)}>
      {(index) => <Squared half={halfAt(difficulty, index)} answers={answers} />}
    </ExercisePages>
  );
}

/** Millimetres. */
const ROOM = { width: 160, height: 92 };

/** One half is drawn. Children count squares to find the other one. */
function Squared({ half: { width, height, lines }, answers }: { half: Half; answers: boolean }) {
  // A row of squares stays free around the picture.
  const [across, down] = [width + 1, height + 1];
  const size = Math.min(ROOM.width / (2 * across), ROOM.height / (down + 1));
  const [columns, rows] = [Array.from({ length: 2 * across + 1 }, (_, i) => i - across), Array.from({ length: down + 2 }, (_, i) => i - 1)];
  const shape = (side: 1 | -1) => lines.map((line) => `M${line.map(([x, y]) => `${x * side} ${y}`).join('L')}`).join('');
  return (
    <svg className="pt-squared" viewBox={`${-across - 0.1} -1.1 ${2 * across + 0.2} ${down + 1.2}`} style={{ width: `${size * 2 * across}mm`, height: `${size * (down + 1)}mm` }} aria-hidden>
      <path d={`${columns.map((x) => `M${x} -1V${down}`).join('')}${rows.map((y) => `M${-across} ${y}H${across}`).join('')}`} stroke="#A9B4CC" strokeWidth=".045" />
      <path d={`M0 -1V${down}`} stroke="#1E2A5A" strokeWidth=".13" strokeDasharray=".01 .3" strokeLinecap="round" />
      <path d={shape(-1)} stroke="#1E2A5A" strokeWidth=".16" />
      {answers && <path d={shape(1)} stroke="#D9382E" strokeWidth=".16" />}
    </svg>
  );
}
