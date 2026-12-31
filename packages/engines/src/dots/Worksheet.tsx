import { ExercisePages, useWorksheet, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { LIST } from './list.ts';
import type { DotsConfig, DotsRound } from './logic.ts';
import { curvePath, curvesOf, pointOn, readDots } from './outline.ts';
import './paper.css';
import { placeLabels } from './paper.ts';
import { PICTURES } from './pictures/index.ts';
import { S } from './strings.ts';

/* All lengths are millimetres. */

/** Pictures with more dots than this have a page of their own. */
const FEW = 14;
/** The room for a picture, alone on its page and with another one below. */
const ROOM = { width: 164, alone: 200, half: 98 };
const DOT = 1.5;
/** Numbers stand around the outermost dots. */
const EDGE = 8;

/** Dots for a pencil. Some lines are already there, so that something can be coloured in afterwards. */
export function Worksheet({ config: { mode }, rounds }: WorksheetProps<DotsConfig, DotsRound>) {
  const { t } = useLocale();
  const isAlone = rounds.length === 1 || rounds.some(({ picture }) => LIST[picture].dots > FEW);
  const task = { next: S.follow, numbers: S.numbers, letters: S.letters, steps: S.jumps }[mode];
  return (
    <ExercisePages items={rounds} perPage={isAlone ? 1 : 2} instruction={t(task)}>
      {(round) => <Sheet round={round} height={isAlone ? ROOM.alone : ROOM.half} />}
    </ExercisePages>
  );
}

function Sheet({ round: { mode, picture: id, labels, step }, height }: { round: DotsRound; height: number }) {
  const { t, n } = useLocale();
  const { answers } = useWorksheet();
  const picture = PICTURES[id];
  const zoom = Math.min((ROOM.width - EDGE * 2) / picture.width, (height - EDGE * 2) / picture.height);
  /** Millimetres in the units of the drawing. */
  const mm = (value: number) => value / zoom;
  const dots = readDots(picture.dots);
  const curves = curvesOf(dots);
  const letters = height === ROOM.alone ? 5.4 : 4.8;
  const texts = labels.map((label) => (typeof label === 'number' ? n(label) : label));
  const longest = Math.max(1, ...texts.map((text) => text.length));
  const places = placeLabels(dots, mm(letters), mm(letters * 0.24 * (longest - 1)));
  const isGuided = mode === 'next';
  const start = pointOn(curves[0], Math.min(0.4, mm(9) / Math.hypot(dots[1].x - dots[0].x, dots[1].y - dots[0].y)));
  const turn = (Math.atan2(start.y - dots[0].y, start.x - dots[0].x) * 180) / Math.PI;

  return (
    <div className="dt-sheet">
      {step !== null && (
        <b dir="ltr">
          {step < 0 ? '−' : '+'}
          {n(Math.abs(step))}
        </b>
      )}
      <svg
        viewBox={`${-mm(EDGE)} ${-mm(EDGE)} ${picture.width + mm(EDGE * 2)} ${picture.height + mm(EDGE * 2)}`}
        style={{ width: `${picture.width * zoom + EDGE * 2}mm`, height: `${picture.height * zoom + EDGE * 2}mm` }}
        aria-hidden="true"
      >
        <path d={picture.inside} strokeWidth={mm(0.55)} />
        {(isGuided || answers) && curves.map((curve, i) => <path key={i} d={curvePath(curve)} data-part={answers ? 'answer' : 'guide'} strokeWidth={mm(answers ? 1 : 0.8)} strokeDasharray={answers ? undefined : `0 ${mm(2.6)}`} />)}
        {isGuided && <path data-part="arrow" d={`M0 ${-mm(2.4)}L${mm(4)} 0L0 ${mm(2.4)}Z`} transform={`translate(${start.x} ${start.y}) rotate(${turn})`} />}
        {dots.map(({ x, y }, i) => (
          <circle key={i} cx={x} cy={y} r={mm(i === 0 ? DOT * 1.6 : DOT)} data-first={i === 0 || undefined} strokeWidth={mm(0.9)} />
        ))}
        {texts.map((text, i) => (
          <text key={i} x={places[i].x} y={places[i].y} fontSize={mm(letters)} strokeWidth={mm(1.4)}>
            {text}
          </text>
        ))}
      </svg>
      {!isGuided && (
        <p>
          {t(S.what)}
          <span>{answers && t(LIST[id].name)}</span>
        </p>
      )}
    </div>
  );
}
