import { useId, type Ref } from 'react';
import { Img, svgUrl } from '@zero1/art';
import { NET, type Pitch } from './pitch.ts';
import { goalArt, goalBox, NET_BACK } from './pitchArt.ts';
import { toScreen, type Place } from './place.ts';
import { threads } from './net.ts';

/** Above the line in the drawing of the net. */
const HIGH = 2.6;

/** The net behind the line. `threadsRef` is the path that moves when a ball flies in. */
export function Net({ place, pitch: { goal }, threadsRef }: { place: Place; pitch: Pitch; threadsRef: Ref<SVGPathElement> }) {
  const id = useId();
  const { unit, tilt } = place;
  const { x, y } = toScreen(place, { x: goal.x - goal.width / 2, y: 0 });
  const { net, back } = threads(goal.width, tilt, { x: 0, far: 0 });
  return (
    <svg className="fb-net" viewBox={`-0.4 ${-HIGH} ${goal.width + 0.8} ${HIGH}`} style={{ left: x - 0.4 * unit, top: y - HIGH * unit, width: (goal.width + 0.8) * unit, height: HIGH * unit }} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1={-NET * tilt - NET_BACK} x2="0" y2={-NET * tilt} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1B46B8" stopOpacity=".5" />
          <stop offset="1" stopColor="#0E6A6B" stopOpacity=".34" />
        </linearGradient>
      </defs>
      <path d={back} fill={`url(#${id})`} />
      <path ref={threadsRef} d={net} className="fb-threads" />
    </svg>
  );
}

export function Posts({ place, pitch: { goal } }: { place: Place; pitch: Pitch }) {
  const { x, y } = toScreen(place, { x: goal.x, y: 0 });
  const { width, height, foot } = goalBox(goal.width);
  return <Img src={svgUrl(goalArt(goal.width))} alt="" className="fb-posts" style={{ left: x - (width / 2) * place.unit, top: y - foot * place.unit, width: width * place.unit, height: height * place.unit }} />;
}
