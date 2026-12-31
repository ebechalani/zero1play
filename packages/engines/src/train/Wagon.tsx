// The locomotive and the wagons as they stand on the rails, in the shed and on paper.
import type { CSSProperties, MouseEvent } from 'react';
import { Drawing } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { CharacterView, Picture } from '@zero1/engine-sdk';
import { LOADS, type Load } from './loads.ts';
import { coveredWagon, ENGINE, ENGINE_WHEELS, loadOf, locomotive, openWagon, WAGON, wheel, WHEELS, WINDOW } from './wagons.ts';

const part = (value: number, whole: number) => `${(value / whole) * 100}%`;

const Wheels = ({ at, width }: { at: readonly (readonly [number, number, number])[]; width: number }) =>
  at.map(([x, y, r]) => <Drawing key={x} svg={wheel()} className="train-wheel" style={{ left: part(x - r, width), top: part(y - r, WAGON.height), width: part(2 * r, width) }} />);

export interface WagonProps {
  /** A load of ours, or a picture. */
  id: string;
  resource: Resource | undefined;
  /** The colour of an open wagon. */
  paint: number;
}

export function Wagon({ id, resource, paint }: WagonProps) {
  const isLoad = !resource && (LOADS as readonly string[]).includes(id);
  return (
    <span className="train-wagon">
      {isLoad ? (
        <Drawing svg={loadOf(id as Load)} className="train-art" />
      ) : (
        <>
          <Drawing svg={openWagon(paint)} className="train-art" />
          <Picture resource={resource} alt="" className="train-picture" />
        </>
      )}
      <Wheels at={WHEELS} width={WAGON.width} />
    </span>
  );
}

export const Covered = () => (
  <span className="train-wagon">
    <Drawing svg={coveredWagon()} className="train-art" />
    <Wheels at={WHEELS} width={WAGON.width} />
  </span>
);

const PANE: CSSProperties = { insetInlineStart: part(WINDOW.x, ENGINE.width), top: part(WINDOW.y, ENGINE.height), width: part(WINDOW.width, ENGINE.width), height: part(WINDOW.height, ENGINE.height) };

interface LocomotiveProps {
  friend?: string;
  isWaving?: boolean;
  onTouch?(engine: Element): void;
}

export function Locomotive({ friend, isWaving = false, onTouch }: LocomotiveProps) {
  return (
    <span className="train-engine" data-engine aria-hidden onClick={onTouch && ((event: MouseEvent) => onTouch(event.currentTarget))}>
      <span className="train-steam">
        <i />
        <i />
        <i />
      </span>
      <span className="train-body">
        <Drawing svg={locomotive()} className="train-art" />
        <Wheels at={ENGINE_WHEELS} width={ENGINE.width} />
      </span>
      {friend && (
        <span className="train-pane" style={PANE}>
          <CharacterView id={friend} expression={isWaving ? 'waving' : 'happy'} className="train-friend" />
        </span>
      )}
    </span>
  );
}
