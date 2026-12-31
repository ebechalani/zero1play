import type { RefObject } from 'react';
import { outlineOf } from './placing.ts';
import { canvasOf } from './RoomThing.tsx';
import { ThingPicture } from './ThingPicture.tsx';
import { unitOf } from './units.ts';
import type { Held } from './useHand.ts';

/** A thing in the hand, as large as it is in the room. */
export function Carried({ held, scene }: { held: Held; scene: RefObject<HTMLElement | null> }) {
  const unit = unitOf(scene.current!);
  const { left, top, right, bottom } = outlineOf(held);
  return (
    <span className="room-carried" style={{ width: (right - left) * unit, height: (bottom - top) * unit }}>
      <span className="room-turned" data-flip={held.item.flip || undefined}>
        <span className="room-picture" style={canvasOf(held)}>
          <ThingPicture reward={held.reward} thing={held.thing} />
        </span>
      </span>
    </span>
  );
}
