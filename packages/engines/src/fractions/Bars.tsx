// Whole bars of ten slices with a ribbon around them, and a tray with ten places for the others.
import type { CSSProperties } from 'react';
import { useLocale } from '@zero1/i18n';
import type { Pile, Tone } from './steps.ts';

export interface PileViewProps {
  pile: Pile;
  /** Pixels: how long one bar is. */
  length: number;
  /** Trays that are always there, also when they are empty. */
  hasTray?: boolean;
  /** Only so many places: what still has to be taken away. */
  ghosts?: { wholes: number; slices: number };
  /** Numbers on the slices and bars, to count along. */
  isCounted?: boolean;
}

export function PileView({ pile, length, hasTray = false, ghosts, isCounted }: PileViewProps) {
  const { wholes, loose } = pile;
  const { n } = useLocale();
  const places = ghosts ? Math.max(ghosts.slices, loose.length) : 10;
  return (
    <span className="fx-pile" style={{ '--bar': `${length}px` } as CSSProperties} aria-hidden>
      {Array.from({ length: Math.max(wholes.length, ghosts?.wholes ?? 0) }, (_, i) =>
        wholes[i] ? <Bar key={i} tones={wholes[i]} mark={isCounted ? n(i + 1) : undefined} /> : <span key={i} className="fx-bar" data-ghost><Places count={10} /></span>,
      )}
      {(hasTray || loose.length > 0 || (ghosts?.slices ?? 0) > 0) && (
        <span className="fx-bar" data-tray>
          {/* Nothing lies here yet: then the places say how many slices a whole bar has. */}
          <Places count={places} mark={isCounted && !ghosts && wholes.length + loose.length === 0 ? n : undefined} />
          {loose.map((tone, i) => (
            <span key={i} className="fx-slice" data-tone={tone}>
              {isCounted && <b>{n(i + 1)}</b>}
            </span>
          ))}
        </span>
      )}
    </span>
  );
}

const Places = ({ count, mark }: { count: number; mark?(place: number): string }) => (
  <span className="fx-places">
    {Array.from({ length: count }, (_, i) => <i key={i}>{mark?.(i + 1)}</i>)}
  </span>
);

export function Bar({ tones, mark }: { tones: readonly Tone[]; mark?: string }) {
  return (
    <span className="fx-bar" data-whole>
      {tones.map((tone, i) => <span key={i} className="fx-slice" data-tone={tone} style={{ '--from': i - 4.5 } as CSSProperties} />)}
      <span className="fx-ribbon">{mark && <b>{mark}</b>}</span>
    </span>
  );
}

/** A bar is this many times longer than high, with the space below it. */
const BAR_ASPECT = 5;
/** The length of a bar so that all rows fit into the room, in one column or in two. */
export function barLength(rows: number, { width, height }: { width: number; height: number }, most = 620): number {
  return Math.max(0, Math.floor(Math.min(width, (height / rows) * BAR_ASPECT, most)));
}
