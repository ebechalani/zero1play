import { useMemo, type CSSProperties, type ReactNode } from 'react';
import type { Resource } from '@zero1/core';
import { Drawing, Icon } from '@zero1/art';
import { DropTarget, FitText, Picture, useIsAsking, useTargetView, type DropTargetProps } from '@zero1/engine-sdk';
import { basketLayers, rampFor } from './art.ts';
import { TAG, type Tag } from './room.ts';
import { basketShape, HEIGHT, spotsIn } from './shape.ts';

/** On its tile a picture has some air around it. This is the size of a tile whose picture is as large as a thing in a basket. */
const TILE = 1.17;

interface BasketProps extends Pick<DropTargetProps, 'id' | 'label' | 'accepts'> {
  /** Its place in the row of baskets. */
  index: number;
  /** What is written on the tag. */
  name: string;
  /** The picture on the tag. Null for a basket without one. */
  icon: Resource | null;
  color: string;
  aspect: number;
  /** Pixels. */
  height: number;
  /** Where it stands on its board. */
  row: { isFirst: boolean; isLast: boolean };
  tag: Tag;
  /** How many things it has to hold in the end. */
  room: number;
  /** For screen readers: its name and how much is in it. */
  title: string;
  hint: boolean;
  /** A hint tells that the thing in mind does not belong here. */
  quiet: boolean;
  /** Somebody touched the basket, or one of the things in it. */
  onTouch(pieceId?: string): void;
  /** The things in it. Each one gets the style of its spot. */
  children(spot: (index: number) => CSSProperties): ReactNode;
}

/** A woven basket. It opens its mouth when it could get something, and everything that was sorted looks out of it. */
export function Basket({ id, label, accepts, index, name, icon, color, aspect, height, row, tag, room, title, hint, quiet, onTouch, children }: BasketProps) {
  const view = useTargetView(id);
  const asking = useIsAsking();
  const { ramp, layers, shape, inside } = useMemo(() => {
    const [ramp, shape] = [rampFor(color, index), basketShape(aspect)];
    return { ramp, shape, layers: basketLayers(aspect, ramp), inside: spotsIn(shape, room) };
  }, [color, index, aspect, room]);

  const unit = height / HEIGHT;
  const spot = (i: number) => {
    const { x, y, tilt, row } = inside.spots[i];
    const [side, air] = [inside.size * TILE * unit, (inside.size * (TILE - 1) * unit) / 2];
    return { '--piece-w': `${side}px`, '--piece-h': `${side}px`, left: x * unit - air, top: y * unit - air, '--tilt': `${tilt}deg`, '--row': row } as CSSProperties;
  };
  const style = {
    '--light': ramp.light, '--base': ramp.base, '--deep': ramp.deep, '--shade': ramp.shade,
    '--mouth': `${shape.y}%`, '--ground': `${shape.ground}%`,
    // While the mouth opens, the wall below it gives way by as much.
    '--give': shape.ry / (shape.ground - shape.y - shape.ry),
    '--i': index,
  } as CSSProperties;
  return (
    <DropTarget
      id={id}
      label={label}
      accepts={accepts}
      // Above the mouth, so that nobody loses sight of the name.
      waitAt={0.08}
      className="sort-basket"
      style={style}
      role="group"
      aria-label={title}
      data-first={row.isFirst || undefined}
      data-last={row.isLast || undefined}
      data-hint={hint || undefined}
      data-quiet={quiet || undefined}
      onClick={({ target }) => {
        const touched = target as Element;
        if (!touched.closest('[data-place]')) onTouch(touched.closest<HTMLElement>('[data-piece]')?.dataset.piece);
      }}
    >
      <div className="sort-body">
        <Drawing className="sort-layer" svg={layers.under} />
        <Drawing className="sort-layer sort-mouth" svg={layers.mouth} />
        {children(spot)}
        <Drawing className="sort-layer sort-wall" svg={layers.wall} />
        <Drawing className="sort-layer sort-rim" svg={layers.rim} />
        <TagOf {...tag} name={name} icon={icon} label={label} isAway={asking} />
      </div>
      {hint ? <Icon name="hint" className="sort-sign" /> : asking && view !== 'idle' && <Icon name="arrow-down" className="sort-sign" />}
    </DropTarget>
  );
}

/** Hangs on the basket and says what it is for, with a picture and a word. Without a picture, a loudspeaker tells everybody who cannot read what a touch does. */
function TagOf({ lying, picture, text, letters, name, icon, label, isAway }: Tag & { name: string; icon: Resource | null; label: string; isAway: boolean }) {
  const style = {
    '--picture': `${picture}px`, '--letters': `${letters}px`, '--text-w': `${text?.width ?? 0}px`, '--text-h': `${text?.height ?? 0}px`,
    '--under': TAG.under, '--beside': TAG.beside, '--end': TAG.end, '--below': TAG.below, '--air': TAG.air,
  } as CSSProperties;
  if (!icon && !name) return null;
  return (
    // The basket around it hears the click.
    <button type="button" className="sort-tag" style={style} data-lying={lying || undefined} aria-label={label} tabIndex={isAway ? -1 : 0}>
      <span className="sort-badge">{icon ? <Picture resource={icon} still alt="" /> : <Icon name="sound" />}</span>
      {name && text && (
        <span className="sort-plate">
          {/* Makes the plate as wide as its word. */}
          <span className="sort-width" aria-hidden>{name}</span>
          <FitText>{name}</FitText>
        </span>
      )}
    </button>
  );
}
