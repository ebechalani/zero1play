// The patches of a football, and how they turn while it rolls.

type Vector = [number, number, number];

/** The corners of a body with twenty sides: that is where the twelve dark patches of a football are. */
const LONG = (1 + Math.sqrt(5)) / 2;
export const PATCHES: Vector[] = [-1, 1].flatMap((a) =>
  [-LONG, LONG].flatMap((b): Vector[] => [[0, a, b], [a, b, 0], [b, 0, a]].map(([x, y, z]) => {
    const size = Math.hypot(a, b);
    return [x / size, y / size, z / size];
  })),
);

/** Turns every patch as a ball does that rolls by (dx, dy): `x` goes right, `y` towards the child, `z` up. */
export function rollBy(patches: Vector[], dx: number, dy: number, radius: number): Vector[] {
  const way = Math.hypot(dx, dy);
  if (way < 1e-6) return patches;
  const [ax, ay] = [-dy / way, dx / way];
  const [cos, sin] = [Math.cos(way / radius), Math.sin(way / radius)];
  return patches.map(([x, y, z]) => {
    const along = (ax * x + ay * y) * (1 - cos);
    return [x * cos + ay * z * sin + ax * along, y * cos - ax * z * sin + ay * along, z * cos + (ax * y - ay * x) * sin];
  });
}

/** Where a patch is seen on a ball of radius 1, for somebody who looks down at an angle. `front` is negative for the hidden half. */
export function seen([x, y, z]: Vector, tilt: number): { x: number; y: number; front: number; turn: number } {
  const up = Math.sqrt(1 - tilt ** 2);
  const [sx, sy] = [x, y * tilt - z * up];
  return { x: sx, y: sy, front: y * up + z * tilt, turn: (Math.atan2(sy, sx) * 180) / Math.PI };
}
