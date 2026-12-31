import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { paintingOf } from '../pictures/hanging.ts';
import { isInFront, outlineOf, sizesOf } from './placing.ts';
import { glide } from './reactions.ts';
import { K } from './strings.ts';
import { follow, unitOf } from './units.ts';
import type { Piece } from './useRoom.ts';

export interface HandlesProps {
  piece: Piece;
  room: readonly Piece[];
  view: RefObject<HTMLElement | null>;
  scene: RefObject<HTMLElement | null>;
  onSize(factor: number): void;
  onTurn(): void;
  onFront(): void;
  onAway(): void;
}

/** One press makes a thing this much larger. */
export const STEP = 1.15;
const GAP = 14;
/** Half the height of the buttons at the sides, and a little space. */
const LOOK = 48;

/** Five large buttons next to the chosen thing. */
export function Handles({ piece, room, view, scene, onSize, onTurn, onFront, onAway }: HandlesProps) {
  const { t } = useLocale();
  const bar = useRef<HTMLDivElement>(null);
  const { min, max } = sizesOf(piece.thing);
  const { scale } = piece.item;

  useLayoutEffect(() => {
    const frame = view.current!;
    const own = bar.current!;
    const { left, top, right, bottom } = outlineOf(piece);
    let seenAt = 0;
    const place = () => {
      const around = frame.getBoundingClientRect();
      const box = scene.current!.getBoundingClientRect();
      const unit = unitOf(scene.current!);
      // Chosen, moved with the keys, or in a window with another shape: it comes into sight.
      if (seenAt !== around.width * unit) {
        seenAt = around.width * unit;
        const from = box.left - around.left + left * unit - 2 * GAP;
        const to = box.left - around.left + right * unit + 2 * GAP - around.width;
        // Something wider than the window: its middle.
        const by = to > from ? (from + to) / 2 : Math.min(from, 0) || Math.max(to, 0);
        void frame.scrollBy({ left: by, behavior: glide() });
      }
      const middle = box.left - around.left + ((left + right) / 2) * unit;
      const above = box.top - around.top + top * unit - GAP - own.offsetHeight;
      const below = box.top - around.top + bottom * unit + GAP;
      const x = Math.min(Math.max(middle - own.offsetWidth / 2, 8), around.width - own.offsetWidth - 8);
      // Above the thing, below it, or over its lower part when it fills the whole window.
      const y = above >= 8 ? above : below + own.offsetHeight <= around.height - 8 ? below : around.height - own.offsetHeight - 8;
      // Where one can look around in the room, the buttons for that stand in the middle of both sides.
      const free = around.height / 2 - LOOK - own.offsetHeight;
      const isInTheWay = frame.scrollWidth > frame.clientWidth && y > free && y < around.height / 2 + LOOK;
      own.style.translate = `${x}px ${isInTheWay ? Math.max(free, 8) : y}px`;
    };
    place();
    return follow(frame, place);
  }, [piece, view, scene]);

  return (
    <div className="room-handles" role="toolbar" aria-label={t(K.change, { thing: t(piece.reward.name) })} ref={bar}>
      <RoundButton icon="plus" color="leaf" label={t(K.larger)} disabled={scale >= max - 0.001} onClick={() => onSize(STEP)} />
      <RoundButton icon="minus" color="leaf" label={t(K.smaller)} disabled={scale <= min + 0.001} onClick={() => onSize(1 / STEP)} />
      <RoundButton icon="repeat" color="turquoise" label={t(K.turn)} onClick={onTurn} />
      <RoundButton icon="layers" color="purple" label={t(K.front)} disabled={isInFront(piece, room)} onClick={onFront} />
      <RoundButton icon="packs" color="coral" label={t(paintingOf(piece.reward) ? K.awayPainting : K.away)} onClick={onAway} />
    </div>
  );
}
