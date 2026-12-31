import { useMemo } from 'react';
import { draw, Drawing } from '@zero1/art';
import { bodyOf, layoutOf, spotAt, type Layout } from './layout.ts';
import { placeOf, type PlaceId, type World } from './places.ts';
import { boxStyle, SceneView, type Frame } from './SceneView.tsx';

/** A red ball stands for whoever hides. The child has to look at the place and not at the picture. */
export const BALL = draw('where-ball', (a) => a.ball(100, 104, 88, 88, 'red', { shade: 0.1 }), 200, 200);

/**
 * The same place, shown as clearly as possible: only what the words are about, and somebody's left as
 * one sees it from behind. It has the same layout as the big picture, so the two can never disagree.
 */
export function miniOf(world: World, place: PlaceId): { world: World; place: PlaceId } {
  const { at, mark, side } = placeOf(place);
  if (world.person) {
    const seen = side || at === 'left' || at === 'right' ? 'back' : 'front';
    if (!side || seen === world.person.seen) return { world: { ...world, person: { ...world.person, seen } }, place };
    // Seen from the other side, the mark that was at the left of the picture is at the right.
    return { world: { ...world, person: { ...world.person, seen } }, place: place.replace(/^\d/, String(1 - mark!)) };
  }
  if (mark === undefined) return { world, place };
  return { world: { ...world, marks: [world.marks[mark]] }, place: place.replace(/^\d/, '0') };
}

/** Only what stands there and this one spot, with a little air around it, in the middle of a box. */
export function closeUp(layout: Layout, place: PlaceId, width: number, height: number): Frame {
  const boxes = [...layout.marks, ...(layout.person ? [layout.person] : [])].map(bodyOf);
  boxes.push(spotAt(layout, place).box);
  const left = Math.min(...boxes.map(({ x }) => x)) - 16;
  const right = Math.max(...boxes.map(({ x, width }) => x + width)) + 16;
  const top = Math.min(...boxes.map(({ y }) => y)) - 14;
  const bottom = Math.max(...boxes.map(({ y, height }) => y + height)) + 12;
  const scale = Math.min(width / (right - left), height / (bottom - top));
  return { scale, view: { x: (left + right - width / scale) / 2, y: (top + bottom - height / scale) / 2, width: width / scale, height: height / scale } };
}

export function Mini({ world: big, place: answer, width, height }: { world: World; place: PlaceId; width: number; height: number }) {
  const { world, place, layout, frame, spot } = useMemo(() => {
    const small = miniOf(big, answer);
    const layout = layoutOf(small.world);
    const frame = closeUp(layout, small.place, width, height);
    return { ...small, layout, frame, spot: spotAt(layout, small.place) };
  }, [big, answer, width, height]);
  return (
    <span className="wh-mini" data-place={place} style={{ width, height }} aria-hidden>
      <SceneView world={world} layout={layout} frame={frame} plain>
        <Drawing svg={BALL} className="wh-mini-ball" style={boxStyle(frame, spot.box, spot.layer)} />
      </SceneView>
    </span>
  );
}
