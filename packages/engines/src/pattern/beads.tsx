// Beads, rings, and what is written below them.
import type { ReactNode } from 'react';
import type { Resource } from '@zero1/core';
import { draw, Drawing, Icon } from '@zero1/art';
import { Caption, DropTarget, PictureTile, useTargetView, type PieceState } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Point } from './layout.ts';
import { S } from './strings.ts';

/** A picture on a round piece of vinyl. */
export const Ball = ({ resource, state }: { resource: Resource | undefined; state?: PieceState }) => <PictureTile resource={resource} state={state} className="pattern-ball" />;

/** A name below a bead. Screen readers know it from the bead itself. */
export const Name = ({ children, letters, width }: { children: string; letters: number; /** For words that may need two lines. */ width?: number }) => (
  <span className="pattern-name" style={{ fontSize: letters, width }} data-broad={width !== undefined || undefined} aria-hidden>
    <Caption style={{ fontSize: 'inherit' }}>{children}</Caption>
  </span>
);

const RING = draw('pattern-ring', (a) => a.ring(256, 256, 252, 252, 66, 'yellow'), 512, 512);

interface GapProps {
  id: string;
  /** Position in the row, from 1. */
  position: number;
  /** This is the ring that gets the next bead. */
  isWaiting: boolean;
  onChoose(): void;
  /** The bead, as soon as it is there. */
  children: ReactNode;
}

/** An empty place on the string: a golden Zero that waits for its bead. */
export function Gap({ id, position, isWaiting, onChoose, children }: GapProps) {
  const { t, n } = useLocale();
  const isFull = Boolean(children);
  return (
    <DropTarget id={id} label={t(S.place, { n: n(position) })} accepts={!isFull} className="pattern-gap" data-full={isFull || undefined} data-waiting={isWaiting || undefined}>
      <span className="pattern-ring">
        <span className="pattern-ring-hole" />
        <Drawing svg={RING} />
      </span>
      {isFull ? children : <button type="button" className="pattern-gap-button" aria-label={t(S.empty, { n: n(position) })} aria-current={isWaiting || undefined} onClick={onChoose} />}
      {isWaiting && <Icon name="arrow-down" className="pattern-gap-sign" />}
    </DropTarget>
  );
}

interface HaloProps extends Point {
  id: string;
  index: number;
  isWaiting: boolean;
}

/** Light behind a ring. It lies below the string, which can be seen through every empty ring. */
export const Halo = ({ id, index, isWaiting, x, y }: HaloProps) => (
  <span className="pattern-halo" data-halo={index} data-view={useTargetView(id)} data-waiting={isWaiting || undefined} style={{ left: x, top: y }} />
);
