import type { CSSProperties, ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import { cx } from '@zero1/ui';
import { markArt } from './furniture.ts';
import { LAYER, type Layout, type Rect, type Standing } from './layout.ts';
import { PERSON_BOX, personSvg } from './people.ts';
import { isOutside, type World } from './places.ts';
import { roomSvg } from './room.ts';

export interface Frame {
  /** The part of the world that can be seen, and how many pixels one step of it has. */
  view: Rect;
  scale: number;
}

/** Shows everything that matters, and as much of the room around it as there is space. */
export function frameOf({ view }: Pick<Layout, 'view'>, width: number, height: number): Frame {
  const scale = Math.min(width / view.width, height / view.height);
  const [seenWidth, seenHeight] = [width / scale, height / scale];
  // More wall than floor: whatever is left over goes above.
  const below = Math.min(26, (seenHeight - view.height) * 0.3);
  return { scale, view: { x: -seenWidth / 2, y: view.y + view.height + below - seenHeight, width: seenWidth, height: seenHeight } };
}

/** Something of the world as a box in pixels. */
export const boxStyle = ({ view, scale }: Frame, { x, y, width, height }: Rect, zIndex?: number): CSSProperties => ({
  left: (x - view.x) * scale,
  top: (y - view.y) * scale,
  width: width * scale,
  height: height * scale,
  zIndex,
});

const scaled = ({ x, scale }: Standing, box: Rect): Rect => ({ x: x + box.x * scale, y: box.y * scale, width: box.width * scale, height: box.height * scale });

export interface SceneViewProps {
  world: World;
  layout: Layout;
  frame: Frame;
  /** Without the room, for the small pictures on the answers. */
  plain?: boolean;
  /** Which one wobbles, because somebody touched it: the marks are counted first, then the person. */
  touched?: number | null;
  className?: string;
  children?: ReactNode;
}

/** The world with everything that stands in it. What hides here comes as children, with the layer of its spot. */
export function SceneView({ world, layout, frame, plain = false, touched, className, children }: SceneViewProps) {
  return (
    <div className={cx('wh-scene', className)} dir="ltr">
      {!plain && <Drawing svg={roomSvg(rounded(frame.view), rounded(layout.view), isOutside(world.marks), world.tint)} className="wh-room" />}
      {layout.marks.map((mark, i) => {
        const art = markArt(mark.id as World['marks'][number], mark.mirrored);
        const style = (layer: number) => boxStyle(frame, scaled(mark, art.box), layer);
        const isTouched = touched === i || undefined;
        return [
          <Drawing key={`${i}back`} svg={art.back} className="wh-mark" data-touched={isTouched} style={style(LAYER.back)} />,
          <Drawing key={`${i}front`} svg={art.front} className="wh-mark" data-touched={isTouched} style={style(LAYER.front)} />,
        ];
      })}
      {layout.person && world.person && (
        <Drawing svg={personSvg(world.person.id, world.person.seen)} className="wh-mark" data-touched={touched === layout.marks.length || undefined} style={boxStyle(frame, scaled(layout.person, PERSON_BOX), LAYER.front)} />
      )}
      {children}
    </div>
  );
}

const rounded = ({ x, y, width, height }: Rect): Rect => ({ x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) });
