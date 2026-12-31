import type { CSSProperties, ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import { FitText, Picture, Tile, type PieceState } from '@zero1/engine-sdk';
import type { Spot } from './layout.ts';
import { HAND } from './signs.ts';
import type { Thing } from './useRiddle.ts';

interface PlaceProps {
  thing: Thing;
  at: Spot;
  size: number;
  /** Pops up a little later than the one before. */
  index: number;
  state: PieceState;
  /** What it does by itself: hop with the others, wave, be heard, or step aside. */
  mood: 'waiting' | 'cheering' | 'waving' | 'heard' | 'aside';
  word?: string;
  onPress(tile: HTMLElement): void;
}

/** The picture of a thing or the drawing of a figure, as large as the box around it. */
export const Look = ({ resource, svg }: Pick<Thing, 'resource' | 'svg'>): ReactNode => (svg ? <Drawing svg={svg} className="odd-figure" /> : <Picture resource={resource} still alt="" className="odd-picture" />);

/** One thing on its round plate. */
export function Place({ thing, at, size, index, state, mood, word, onPress }: PlaceProps) {
  return (
    <div
      className="odd-place"
      data-thing={thing.id}
      data-mood={mood}
      style={{ width: size, height: size, transform: `translate(${at.x}px, ${at.y}px) scale(${at.scale})`, '--piece-w': `${size}px`, '--index': index } as CSSProperties}
    >
      <div className="odd-body">
        <Tile className="odd-tile" size={size} state={state} label={thing.label} onPress={onPress}>
          <span className="odd-look" data-kind={thing.svg ? 'figure' : 'picture'} data-word={word !== undefined || undefined}>
            <Look {...thing} />
          </span>
          {word !== undefined && <FitText className="odd-word">{word}</FitText>}
        </Tile>
        {mood === 'waving' && <Drawing svg={HAND} className="odd-hand" />}
      </div>
    </div>
  );
}
