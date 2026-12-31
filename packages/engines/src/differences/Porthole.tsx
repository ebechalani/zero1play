import type { CSSProperties } from 'react';
import { Drawing } from '@zero1/art';
import type { StageEnv } from '@zero1/engine-sdk';
import type { Shown } from './changes.ts';
import { PORTHOLE } from './drawings.ts';
import { Landscape } from './Landscape.tsx';
import { unitOf, type Spot, type Thing } from './scene.ts';

export interface PortholeProps {
  /** With its frame, in pixels or in millimetres of `unit`. */
  size: number;
  picture: { width: number; height: number };
  placeId: string | null;
  things: readonly Shown[];
  target: Thing;
  point: Spot;
  radius: number;
  /** Quarters. */
  turns: number;
  resource: StageEnv['resource'];
  /** On paper there is only a thick line around it. */
  isPlain?: boolean;
}

/** The hole in the frame is this much of it. */
const HOLE = 0.78;
/** More would only show soft edges. */
const FINEST = 6;

/** A round piece of the picture, enlarged. */
export function Porthole({ size, picture, placeId, things, target, point, radius, turns, resource, isPlain }: PortholeProps) {
  const { width, height } = picture;
  const unit = unitOf(width, height);
  const hole = size * (isPlain ? 0.97 : HOLE);
  const zoom = hole / (2 * radius * target.size * unit);
  const x = target.x * width + point.x * target.size * unit;
  const y = target.y * height - (target.size * unit) / 2 + point.y * target.size * unit;
  /** What cannot be seen through the hole does not have to be drawn. */
  const reach = radius * target.size * 1.05;
  const seen = things.filter((thing) => {
    const [dx, dy] = [Math.abs(thing.x * width - x) / unit, Math.abs(thing.y * height - (thing.size * unit) / 2 - y) / unit];
    return dx < thing.size / 2 + reach && dy < thing.size / 2 + reach;
  });
  return (
    <div className="df-porthole" data-plain={isPlain || undefined} style={{ width: size, height: size }}>
      <div className="df-porthole-hole" style={{ width: hole, height: hole, left: (size - hole) / 2, top: (size - hole) / 2 }}>
        <div className="df-porthole-turn" style={{ transform: `rotate(${turns * 90}deg)` }}>
          <Landscape
            place={resource(placeId ?? '')}
            things={seen}
            resource={resource}
            width={width}
            height={height}
            className="df-enlarged"
            style={{ '--df-detail': Math.min(FINEST, Math.max(1, zoom)), transform: `translate(${hole / 2 - x * zoom}px, ${hole / 2 - y * zoom}px) scale(${zoom})` } as CSSProperties}
          />
        </div>
      </div>
      {!isPlain && <Drawing svg={PORTHOLE} className="df-porthole-frame" />}
    </div>
  );
}
