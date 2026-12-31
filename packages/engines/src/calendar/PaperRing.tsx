import type { CSSProperties } from 'react';
import { AnswerBox, FitText } from '@zero1/engine-sdk';
import { PIECE_SHAPE, planRing } from './ring.ts';
import { RingPicture } from './RingPicture.tsx';
import type { RingId } from './rounds.ts';
import type { CalendarWords } from './useWords.ts';

interface PaperRingProps {
  ring: RingId;
  order: readonly number[];
  /** Empty places, to be written in. */
  gaps?: readonly number[];
  /** Millimetres. */
  width: number;
  height: number;
  words: CalendarWords;
}

/** The ring of the game in fine lines. An arrow in the middle shows the way around. */
export function PaperRing({ ring, order, gaps = [], width, height, words }: PaperRingProps) {
  const { piece, places, line } = planRing(order.length, { width, height });
  return (
    <div className="cal-paper-ring" dir="ltr" style={{ width: `${width}mm`, height: `${height}mm`, '--piece-h': `${piece.height}mm` } as CSSProperties}>
      <svg className="cal-paper-track" viewBox={`0 0 ${width} ${height}`} aria-hidden fill="none">
        <path d={`M${line.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`} stroke="#8593C4" strokeWidth="1.2" strokeDasharray="0 3.2" strokeLinecap="round" />
        <g transform={`translate(${width / 2} ${height / 2})`} stroke="#1E2A5A" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M-10 4A11 11 0 1 1 9 6" /><path d="M13.5 1.5 9 6.5 3.5 3.5" /></g>
      </svg>
      {order.map((item, place) => (
        <div key={item} className="cal-paper-place" style={{ left: `${places[place].x}mm`, top: `${places[place].y}mm`, width: `${piece.height * PIECE_SHAPE}mm`, height: `${piece.height}mm` }}>
          {gaps.includes(item) ? (
            <AnswerBox className="cal-paper-gap" style={{ '--piece-w': `${piece.width}mm`, '--piece-h': `${piece.height * 0.62}mm` } as CSSProperties}><FitText dir="auto">{words.t(words.itemName(ring, item))}</FitText></AnswerBox>
          ) : (
            <>
              <RingPicture ring={ring} item={item} />
              <FitText dir="auto">{words.t(words.itemName(ring, item))}</FitText>
            </>
          )}
        </div>
      ))}
    </div>
  );
}
