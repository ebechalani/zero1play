import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import type { Resource } from '@zero1/core';
import { FitText, Picture, Tile, usePress, type Paint, type PieceState } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Back } from './backs.ts';
import type { MemoryCard } from './logic.ts';

/** Milliseconds at normal speed. How long a card needs to turn over. */
export const TURN = 320;

interface CardProps {
  card: MemoryCard;
  resource: Resource | undefined;
  back: Back;
  /** The front can be seen. */
  isOpen: boolean;
  /** It is about to turn over, together with all the others. */
  isReady: boolean;
  state: PieceState;
  /** Steps back, because a hint is about other cards. */
  isQuiet: boolean;
  /** The child looks at it just now: it is this much bigger and this far away from its place. */
  closeUp: { x: number; y: number; scale: number } | null;
  /** Writes the name below the picture, on one line or two. */
  nameLines: 0 | 1 | 2;
  /** In the solution: the number of its pair, and a colour. */
  pair: { number: number; paint: Paint } | null;
  label: string;
  /** Milliseconds until it moves, when all of them move one after the other. */
  wait: number;
  speed: number;
  calm: boolean;
  onPress(): void;
}

/** A thick vinyl card. It turns over in space whenever `isOpen` changes. */
export function Card({ card, resource, back, isOpen, isReady, state, isQuiet, closeUp, nameLines, pair, label, wait, speed, calm, onPress }: CardProps) {
  const { t, n } = useLocale();
  const button = useTurn(isOpen, { wait, speed, calm });
  const press = usePress(onPress);
  const name = t(resource?.name);
  const isNamed = nameLines > 0 && card.face === 'picture';
  const stateOf = (side: 'front' | 'back'): PieceState => ((side === 'front') === isOpen ? state : 'idle');
  return (
    <button
      ref={button}
      type="button"
      className="mem-card"
      data-card={card.key}
      data-open={isOpen || undefined}
      data-solid={isReady ? 'light' : undefined}
      data-quiet={isQuiet || undefined}
      data-near={closeUp !== null || undefined}
      data-state={state}
      aria-label={label}
      style={{ '--wait': `${wait}ms`, '--edge': back.edge } as CSSProperties}
      {...press}
    >
      <i className="mem-shadow" />
      <span className="mem-lift" style={closeUp ? { translate: `${closeUp.x}px ${closeUp.y}px`, scale: closeUp.scale } : undefined}>
        <span className="mem-turn">
          <i className="mem-core" />
          <i className="mem-core" />
          <span className="mem-side" data-side="back">
            <Tile paint={back.paint} state={stateOf('back')}>
              <span className="mem-back" style={{ backgroundImage: back.wallpaper }}>
                <span className="mem-sign">
                  <i />
                  <i />
                </span>
              </span>
            </Tile>
          </span>
          <span className="mem-side" data-side="front">
            <Tile paint={pair?.paint ?? back.paint} state={stateOf('front')}>
              <span className="mem-paper">
                {card.face === 'word' ? (
                  <FitText className="mem-word">{name}</FitText>
                ) : (
                  // A lost picture shows its name instead, unless that stands below it.
                  <Picture resource={resource} silhouette={card.face === 'shadow'} still alt={isNamed ? '' : undefined} />
                )}
                {isNamed && <FitText className="mem-name" data-lines={nameLines}>{name}</FitText>}
              </span>
            </Tile>
            {pair && <b className="mem-pair">{n(pair.number)}</b>}
          </span>
        </span>
      </span>
    </button>
  );
}

const CLOSED = 'translateZ(calc(var(--thick) / -2)) rotateY(0deg)';
const OPEN = 'translateZ(calc(var(--thick) / -2)) rotateY(calc(180deg * var(--dir, 1)))';

/**
 * Turns the card. It is a body in space (`data-solid`) only as long as it moves and flat
 * otherwise, because 24 bodies with all their layers would keep a small tablet busy. When
 * all of them move at once they are lighter ones.
 */
function useTurn(isOpen: boolean, { wait, speed, calm }: Pick<CardProps, 'wait' | 'speed' | 'calm'>) {
  const button = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(isOpen);
  const movements = useRef<Animation[]>([]);
  useLayoutEffect(() => {
    if (wasOpen.current === isOpen) return;
    wasOpen.current = isOpen;
    if (calm) return;
    // It is still in the air: it goes back the way it came.
    if (movements.current.length > 0) return movements.current.forEach((movement) => movement.reverse());
    const card = button.current!;
    const move = (part: string, ...frames: Keyframe[]) =>
      card.querySelector(part)!.animate(frames, { duration: TURN / speed, delay: wait, easing: 'ease-in-out', fill: 'both' });
    card.setAttribute('data-solid', wait > 0 ? 'light' : '');
    movements.current = [
      move('.mem-turn', { transform: isOpen ? CLOSED : OPEN }, { transform: isOpen ? OPEN : CLOSED }),
      move('.mem-lift', { transform: 'none' }, { transform: 'translateY(-7%) scale(1.07)' }, { transform: 'none' }),
      // The shadow stays on the table and follows the outline of the card.
      move('.mem-shadow', { transform: 'none' }, { transform: 'translateY(6%) scaleX(0.3)', opacity: 0.6 }, { transform: 'none' }),
    ];
    movements.current[0].onfinish = () => {
      card.removeAttribute('data-solid');
      movements.current.forEach((movement) => movement.cancel());
      movements.current = [];
    };
  }, [isOpen, wait, speed, calm]);
  return button;
}
