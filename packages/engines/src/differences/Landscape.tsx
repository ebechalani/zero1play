import type { CSSProperties, ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { Picture, SceneBackdrop } from '@zero1/engine-sdk';
import { cx } from '@zero1/ui';
import type { Shown } from './changes.ts';
import { MEADOW } from './drawings.ts';
import { unitOf, type Thing } from './scene.ts';

/** Where a thing is in a picture of this size: its square, in pixels. */
export function squareOf({ x, y, size }: Pick<Thing, 'x' | 'y' | 'size'>, width: number, height: number) {
  const side = size * unitOf(width, height);
  return { left: x * width - side / 2, top: y * height - side, side };
}

/** A finger covers about this much, in pixels. */
export const FINGER = 64;

/** A round sign around a thing. It is never smaller than a finger, and stays inside of the picture. */
export function circleOf(thing: Pick<Thing, 'x' | 'y' | 'size'>, width: number, height: number, share: number): CSSProperties {
  const { left, top, side } = squareOf(thing, width, height);
  const edge = Math.max(side * share, FINGER);
  const inside = (value: number, room: number) => Math.min(Math.max(value - edge / 2, 2), Math.max(2, room - edge - 2));
  return { left: inside(left + side / 2, width), top: inside(top + side / 2, height), width: edge, height: edge };
}

/** The first hint for a whole picture: this quarter of it. */
export function Quarter({ thing }: { thing: Pick<Thing, 'x' | 'y' | 'size'> }) {
  return <span className="df-quarter" style={{ left: thing.x < 0.5 ? 0 : '50%', top: thing.y - thing.size / 6 < 0.5 ? 0 : '50%' }} />;
}

export interface LandscapeProps {
  place: Resource | undefined;
  things: readonly Shown[];
  resource(id: string): Resource | undefined;
  width: number;
  height: number;
  className?: string;
  style?: CSSProperties;
  /** In front of everything. */
  children?: ReactNode;
}

/** A scene with things standing in it. It is a picture: what can be touched lies in front of it. */
export function Landscape({ place, things, resource, width, height, className, style, children }: LandscapeProps) {
  return (
    <SceneBackdrop resource={place} className={cx('df-landscape', className)} style={{ width, height, ...style }}>
      {!place && <Drawing svg={MEADOW} className="df-meadow" />}
      {things.map((thing) => {
        const { left, top, side } = squareOf(thing, width, height);
        return (
          <span key={thing.at} className="df-thing" data-at={thing.at} data-floats={thing.floats || undefined} style={{ left, top, width: side, height: side }}>
            <span className="df-body" style={{ transform: thing.isTurned ? 'scaleX(-1)' : undefined, filter: thing.hue ? `hue-rotate(${thing.hue}deg) saturate(1.25)` : undefined }}>
              <Picture resource={resource(thing.id)} still alt="" />
            </span>
          </span>
        );
      })}
      {children}
    </SceneBackdrop>
  );
}
