// The round target: how wide the rings are, and where arrows stick in it. The middle is 0, the edge is 1.

/** An arrow in the target. */
export interface Shot {
  /** 0 is the middle. */
  ring: number;
  x: number;
  y: number;
}

/** Radius of the middle. The rings around it share the rest. */
const MIDDLE = 0.26;

/** The outer edge of a ring. */
export const edgeOf = (ring: number, count: number) => MIDDLE + ((1 - MIDDLE) * ring) / (count - 1);
/** Where the number of a ring stands, from the middle. */
export const numberAt = (ring: number, count: number) => (ring === 0 ? 0 : (edgeOf(ring - 1, count) + edgeOf(ring, count)) / 2);

/** Where an arrow lands that nobody aimed with a finger: each a little further around, beside the numbers. */
export function spotIn(ring: number, count: number, shot: number): Shot {
  const angle = ((-52 + shot * 74) * Math.PI) / 180;
  const away = ring === 0 ? MIDDLE * 0.55 : numberAt(ring, count);
  return { ring, x: Math.cos(angle) * away, y: Math.sin(angle) * away };
}

/** The ring at a point, or null beside the target. */
export function ringAt(x: number, y: number, count: number): number | null {
  const away = Math.hypot(x, y);
  for (let ring = 0; ring < count; ring++) if (away <= edgeOf(ring, count)) return ring;
  return null;
}
