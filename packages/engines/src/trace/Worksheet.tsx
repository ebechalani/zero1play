import type { Resource } from '@zero1/core';
import { ExercisePages, Picture, useWorksheet, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { TraceConfig, TraceRound } from './logic.ts';
import { lineOf, signOf, type Sign, type SignName } from './sign.ts';
import type { Line } from './signs.ts';
import { PAPER } from './strings.ts';
import { directionAt, distance, drawn, isDot, pointAt, type Point, type Track } from './track.ts';
import './trace.css';

/* All lengths are millimetres. */

/** The room of an exercise that has a page of its own, or shares it with another one. */
const ROOM = { width: 164, alone: 198, half: 96 };
/** The big sign beside the rows. */
const MODEL = 40;
const ROW = 29;

/** Writing for a pencil: first on grey signs, then on dotted ones, and then alone. */
export function Worksheet({ config: { mode, lookLeft }, rounds, env }: WorksheetProps<TraceConfig, TraceRound>) {
  const { t } = useLocale();
  // The same sign twice only needs more lines, and those are there already.
  const items = rounds.filter((round, i) => rounds.findIndex((other) => other.alphabet === round.alphabet && other.sign === round.sign && other.form === round.form) === i);
  const isBig = items.length === 1 || mode === 'shapes' || (mode === 'lines' && env.difficulty > 1);
  const height = isBig ? ROOM.alone : ROOM.half;
  return (
    <ExercisePages items={items} perPage={isBig ? 1 : 2} instruction={t(mode === 'lines' ? PAPER.lines : mode === 'shapes' ? PAPER.shapes : PAPER.signs)}>
      {(round) =>
        mode === 'lines' ? <Way round={round} height={height} pictures={round.pictureIds.map(env.resource)} looksLeft={lookLeft.includes(round.pictureIds[0])} />
        : mode === 'shapes' ? <Shape round={round} height={height} />
        : <Rows round={round} height={height} />
      }
    </ExercisePages>
  );
}

/* ---------- What pencils follow ---------- */

const round2 = (value: number) => Math.round(value * 100) / 100;
interface InkProps {
  tracks: readonly Track[];
  /** One millimetre is so many units of the sign. */
  mm: number;
}

/** A broad grey line. */
const Grey = ({ tracks, mm, width }: InkProps & { width: number }) => (
  <path className="tr-lines" d={tracks.map(({ points }) => drawn(points)).join('')} stroke="#cfd6ea" strokeWidth={width * mm} />
);
const Dotted = ({ tracks, mm, width = 0.8 }: InkProps & { width?: number }) =>
  tracks.map(({ points, length }, i) =>
    length === 0
      ? <circle key={i} cx={points[0].x} cy={points[0].y} r={1.5 * mm} fill="none" stroke="#5e6ba3" strokeWidth={0.4 * mm} />
      : <path key={i} className="tr-lines" d={drawn(points)} stroke="#5e6ba3" strokeWidth={width * mm} strokeDasharray={`0.01 ${round2(width * 2.4 * mm)}`} />,
  );
const Written = ({ tracks, mm }: InkProps) => <path className="tr-lines" d={tracks.map(({ points }) => drawn(points)).join('')} stroke="#1e2a5a" strokeWidth={1.3 * mm} />;
const Start = ({ at, mm }: { at: Point; mm: number }) => <circle cx={at.x} cy={at.y} r={1.2 * mm} fill="#1e2a5a" />;

/** Arrows and numbers: which stroke comes first, and where it goes. */
function Order({ tracks, mm }: InkProps) {
  const { n } = useLocale();
  const taken: Point[] = [];
  return tracks.map((track, i) => {
    const [start] = track.points;
    const turn = isDot(track) ? 0 : directionAt(track, 0);
    const along = (degrees: number, away: number) => ({ x: start.x + Math.cos((degrees * Math.PI) / 180) * away, y: start.y + Math.sin((degrees * Math.PI) / 180) * away });
    // The number stands behind the start, or beside it when another number is there.
    const place = [turn + 180, turn + 90, turn - 90, turn + 135].map((degrees) => along(degrees, 5.2 * mm)).find((spot) => taken.every((other) => distance(other, spot) > 5.5 * mm)) ?? start;
    taken.push(place);
    const tip = pointAt(track, Math.min(track.points.length - 1, (9 * mm) / (track.step || 1)));
    return (
      <g key={i}>
        <Start at={start} mm={mm} />
        {!isDot(track) && (
          <path className="tr-lines" stroke="#1e2a5a" strokeWidth={0.7 * mm} d={`M${-2 * mm} ${-1.7 * mm}L0 0L${-2 * mm} ${1.7 * mm}`} transform={`translate(${round2(tip.x)} ${round2(tip.y)}) rotate(${round2(directionAt(track, Math.min(track.points.length - 1, (9 * mm) / track.step)))})`} />
        )}
        {tracks.length > 1 && <text className="tr-print-number" x={place.x} y={place.y + 1.5 * mm} fontSize={4.2 * mm}>{n(i + 1)}</text>}
      </g>
    );
  });
}

/* ---------- Letters and numbers ---------- */

function Rows({ round, height }: { round: SignName; height: number }) {
  const sign = signOf(round);
  const count = Math.floor(height / ROW);
  return (
    <div className="tr-print-rows">
      <Big sign={sign} width={MODEL} height={Math.min(height, 62)} />
      <div>
        {Array.from({ length: count }, (_, i) => {
          // Two of three rows are for tracing, and the last ones are empty but for the beginnings.
          const share = i / count;
          return <Row key={i} sign={sign} width={ROOM.width - MODEL - 4} height={height / count} kind={share < 0.3 ? 'grey' : share < 0.62 ? 'dotted' : 'empty'} />;
        })}
      </div>
    </div>
  );
}

const heightOf = ({ lines, box }: Sign) => ({ top: Math.min(0, box.top) - 9, bottom: Math.max(112, box.top + box.height + 9, ...lines.map((line) => line + 3)) });

function Row({ sign, width, height, kind }: { sign: Sign; width: number; height: number; kind: 'grey' | 'dotted' | 'empty' }) {
  const { answers } = useWorksheet();
  const { top, bottom } = heightOf(sign);
  const mm = (bottom - top) / (height - 4);
  const place = Math.max(sign.box.width + 34, 58);
  const count = Math.max(2, Math.floor((width * mm) / place));
  const gap = (width * mm) / count;
  return (
    <svg className="tr-print" viewBox={`0 ${top} ${width * mm} ${bottom - top}`} style={{ width: `${width}mm`, height: `${height - 4}mm`, marginBlock: '2mm' }} aria-hidden="true">
      <SchoolLines sign={sign} right={width * mm} mm={mm} />
      {Array.from({ length: count }, (_, i) => (
        <g key={i} transform={`translate(${round2(gap * (i + 0.5) - sign.box.left - sign.box.width / 2)} 0)`}>
          {kind === 'grey' && <Grey tracks={sign.tracks} mm={mm} width={2.6} />}
          {kind === 'dotted' && <Dotted tracks={sign.tracks} mm={mm} />}
          {kind === 'empty' && answers && <Written tracks={sign.tracks} mm={mm} />}
          {kind !== 'grey' && sign.tracks.slice(0, 1).map(({ points }) => <Start key="start" at={points[0]} mm={mm * 0.8} />)}
        </g>
      ))}
    </svg>
  );
}

const SchoolLines = ({ sign: { lines: [base, ...others] }, right, mm }: { sign: Sign; right: number; mm: number }) => (
  <g stroke="#8a97c8" strokeLinecap="round">
    {others.map((y) => <path key={y} d={`M0 ${y}H${right}`} strokeWidth={0.25 * mm} strokeDasharray={`${1.4 * mm} ${1.4 * mm}`} />)}
    <path d={`M0 ${base}H${right}`} strokeWidth={0.5 * mm} />
  </g>
);

/** One big sign with the order of its strokes. */
function Big({ sign, width, height }: { sign: Sign; width: number; height: number }) {
  const { box, tracks } = sign;
  const edge = 9;
  const mm = Math.max(box.width / (width - 2 * edge), box.height / (height - 2 * edge));
  const [w, h] = [width * mm, height * mm];
  return (
    <svg className="tr-print" viewBox={`${round2(box.left + (box.width - w) / 2)} ${round2(box.top + (box.height - h) / 2)} ${round2(w)} ${round2(h)}`} style={{ width: `${width}mm`, height: `${height}mm` }} aria-hidden="true">
      <Grey tracks={tracks} mm={mm} width={4.4} />
      <Order tracks={tracks} mm={mm} />
    </svg>
  );
}

/* ---------- Shapes and ways ---------- */

function Shape({ round, height }: { round: SignName; height: number }) {
  const { answers } = useWorksheet();
  const sign = signOf(round);
  const small = { width: ROOM.width / 2 - 4, height: height * 0.36 };
  const { box } = sign;
  const mm = Math.max(box.width / (small.width - 16), box.height / (small.height - 16));
  const [w, h] = [small.width * mm, small.height * mm];
  const view = `${round2(box.left + (box.width - w) / 2)} ${round2(box.top + (box.height - h) / 2)} ${round2(w)} ${round2(h)}`;
  return (
    <div className="tr-print-shapes">
      <Big sign={sign} width={ROOM.width} height={height * 0.58} />
      <div>
        {[true, false].map((isDotted) => (
          <svg key={String(isDotted)} className="tr-print" data-framed viewBox={view} style={{ width: `${small.width}mm`, height: `${small.height}mm` }} aria-hidden="true">
            {isDotted && <Dotted tracks={sign.tracks} mm={mm} width={1.1} />}
            {!isDotted && answers && <Written tracks={sign.tracks} mm={mm} />}
            <Start at={sign.tracks[0].points[0]} mm={mm} />
          </svg>
        ))}
      </div>
    </div>
  );
}

/** Millimetres beside a way, and how broad it is. */
const EDGE = 17;
const ROAD = 15;

function Way({ round, height, pictures, looksLeft }: { round: SignName; height: number; pictures: (Resource | undefined)[]; looksLeft: boolean }) {
  const { dir } = useLocale();
  const { answers } = useWorksheet();
  const room = { width: ROOM.width - 2 * EDGE, height: Math.min(height - 2 * EDGE, round.sign === 'spiral' ? ROOM.width - 2 * EDGE : Infinity) };
  const [track] = lineOf(round.sign as Line, { ...room, isUpright: room.height > room.width * 1.1 }, dir === 'rtl').tracks;
  const line = drawn(track.points);
  const ends = [track.points[0], track.points.at(-1)!];
  return (
    <div className="tr-print-way" dir="ltr" style={{ width: `${room.width + 2 * EDGE}mm`, height: `${room.height + 2 * EDGE}mm` }}>
      <svg className="tr-print" viewBox={`${-EDGE} ${-EDGE} ${room.width + 2 * EDGE} ${room.height + 2 * EDGE}`} aria-hidden="true">
        <path className="tr-lines" d={line} stroke="#5e6ba3" strokeWidth={ROAD} />
        <path className="tr-lines" d={line} stroke="#fff" strokeWidth={ROAD - 1.2} />
        {answers ? <path className="tr-lines" d={line} stroke="#1e2a5a" strokeWidth="1.6" /> : <path className="tr-lines" d={line} stroke="#8a97c8" strokeWidth="1" strokeDasharray="0.01 4" />}
        {pictures.length === 0 && ends.map((end, i) => <circle key={i} cx={end.x} cy={end.y} r={i === 0 ? 3 : 4.6} fill={i === 0 ? '#1e2a5a' : 'none'} stroke="#1e2a5a" strokeWidth="1.4" />)}
      </svg>
      {pictures.map((picture, i) => (
        <span key={i} style={{ left: `${ends[i].x + EDGE - 14}mm`, top: `${ends[i].y + EDGE - 14}mm`, transform: i === 0 && looksLeft !== (dir === 'rtl') ? 'scaleX(-1)' : undefined }}>
          <Picture resource={picture} still />
        </span>
      ))}
    </div>
  );
}
