import type { CSSProperties } from 'react';
import { RewardPicture } from '../../../parts/RewardPicture.tsx';
import { paintingOf } from '../pictures/hanging.ts';
import { Framed } from '../pictures/Framed.tsx';
import { frameOf } from './things.ts';
import type { Piece } from './useRoom.ts';

/** What one sees of a thing: a present, or a painting of the child in its frame. */
export function ThingPicture({ reward, thing }: Pick<Piece, 'reward' | 'thing'>) {
  const painting = paintingOf(reward);
  if (!painting) return <RewardPicture reward={reward} />;
  return (
    <span className="room-painting" style={{ '--part': frameOf(thing) } as CSSProperties}>
      <Framed picture={painting} />
    </span>
  );
}
