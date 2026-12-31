import { useState } from 'react';

/** Turns by at most half a circle, whichever way is shorter. */
export function useAngle(wanted: number): number {
  const [angle, setAngle] = useState(wanted);
  const turned = ((((wanted - angle + 180) % 360) + 360) % 360) - 180;
  if (turned !== 0) setAngle(angle + turned);
  return angle;
}
