import { useMemo } from 'react';
import { ExercisePages, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { boardOf, viewOf, type Board } from './board.ts';
import { nearestSolution } from './colouring.ts';
import { pathOf } from './Grounds.tsx';
import type { MapColorsConfig, MapColorsRound } from './logic.ts';
import { PAINTS, type PaintName } from './paints.ts';
import './paper.css';
import { S } from './strings.ts';

/** Tenths of a millimetre: the room for a drawing, two of them on a page. */
const [WIDE, HIGH, EDGE] = [1400, 1000, 24];
const INK = '#1e2a5a';

/** A crayon without colour. The answers give each a number, and show it in the regions as well. */
const Crayon = ({ paint, label }: { paint: PaintName | null; label: string }) => (
  <svg viewBox="0 0 240 85" aria-hidden="true">
    <g fill={paint ? PAINTS[paint].light : '#fff'} stroke={INK} strokeWidth="5" strokeLinejoin="round">
      <path d="M176 22L226 37Q234 42 226 47L176 62Z" />
      <rect x="6" y="10" width="172" height="64" rx="14" />
      <path d="M34 10V74M150 10V74" fill="none" />
    </g>
    {paint && <text x="92" y="58" textAnchor="middle" fontSize="46" fontWeight="800" fill={INK}>{label}</text>}
  </svg>
);

function Drawing({ board, colours, nameOf }: { board: Board; colours: number[] | null; nameOf(colour: number): string }) {
  const isMap = board.form === 'map';
  const view = viewOf(board, { x: EDGE, y: EDGE, width: WIDE - 2 * EDGE, height: HIGH - 2 * EDGE, isTurned: false });
  const fill = (place: number) => (colours ? PAINTS[board.paints[colours[place]! - 1]!].light : '#fff');
  return (
    <svg viewBox={`0 0 ${WIDE} ${HIGH}`} style={{ width: `${WIDE / 10}mm`, height: `${HIGH / 10}mm` }} direction="ltr" aria-hidden="true">
      <g strokeLinejoin="round" strokeLinecap="round" stroke={INK}>
        {view.places.map(({ outline }, i) => isMap && <path key={i} d={pathOf(outline, true)} fill={fill(i)} stroke="none" />)}
        {view.links.map(({ line }, i) => <path key={i} d={pathOf(line)} fill="none" strokeWidth={isMap ? 9 : 13} />)}
        {view.shores.map((shore, i) => <path key={i} d={pathOf(shore, true)} fill={i ? '#fff' : 'none'} strokeWidth="15" />)}
        {view.shores.slice(1).map((shore, i) => {
          const [x, y] = [shore.reduce((sum, point) => sum + point[0], 0) / shore.length, shore.reduce((sum, point) => sum + point[1], 0) / shore.length];
          return <path key={i} d={`M${x - 40} ${y - 10}q20 -20 40 0t40 0M${x - 40} ${y + 18}q20 -20 40 0t40 0`} fill="none" strokeWidth="6" />;
        })}
        {!isMap && view.places.map(({ at: [x, y], room }, i) => (
          <g key={i} strokeWidth="9">
            <rect x={x - room * 0.3} y={y - room * 1.16} width={room * 0.6} height={room * 0.4} rx={room * 0.14} fill="#fff" />
            <circle cx={x} cy={y} r={room} fill={fill(i)} />
          </g>
        ))}
      </g>
      {colours && view.places.map(({ at: [x, y] }, i) => <text key={i} x={x} y={y + 22} textAnchor="middle" fontSize="64" fontWeight="800" fill={INK}>{nameOf(colours[i]!)}</text>)}
    </svg>
  );
}

function Exercise({ round, answers }: { round: MapColorsRound; answers: boolean }) {
  const { n } = useLocale();
  const board = useMemo(() => boardOf(round), [round]);
  const colours = answers ? nearestSolution(board.neighbours, board.neighbours.map(() => 0), board.paints.length) : null;
  return (
    <div className="mc-paper">
      <div className="mc-crayons">{board.paints.map((paint, i) => <Crayon key={paint} paint={answers ? paint : null} label={n(i + 1)} />)}</div>
      <Drawing board={board} colours={colours} nameOf={n} />
    </div>
  );
}

export function Worksheet({ rounds, answers }: WorksheetProps<MapColorsConfig, MapColorsRound>) {
  const { t } = useLocale();
  return (
    <ExercisePages items={rounds} perPage={2} instruction={t(rounds[0]?.form === 'net' ? S.netOnPaper : S.mapOnPaper)}>
      {(round) => <Exercise round={round} answers={answers} />}
    </ExercisePages>
  );
}
