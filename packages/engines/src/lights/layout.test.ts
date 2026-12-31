import { describe, expect, it } from 'vitest';
import { cornerOf, planHouse } from './layout.ts';

const STAGES = [[340, 380], [360, 520], [370, 640], [560, 250], [640, 300], [700, 330], [760, 560], [700, 820], [1100, 640], [1500, 900]] as const;

describe.each(STAGES)('on a stage of %i x %i', (width, height) => {
  it.each([3, 4, 5])('a house with %i windows in a row has its place', (size) => {
    const { cell, wall, roof, sign, moon, door, ground, trees } = planHouse({ width, height }, size);
    // A finger can hit every window, and there is a wall around them.
    expect(cell.h).toBeGreaterThanOrEqual(41);
    expect(cell.w).toBeGreaterThanOrEqual(48);
    const corner = cornerOf({ cell, wall }, size);
    expect(corner.x).toBeGreaterThan(wall.x);
    expect(corner.y).toBeGreaterThan(wall.y);
    // Nothing is cut off.
    expect(roof.y).toBeGreaterThanOrEqual(0);
    expect(roof.x).toBeGreaterThanOrEqual(0);
    expect(roof.x + roof.w).toBeLessThanOrEqual(width);
    expect(ground).toBeLessThan(height);
    expect(ground).toBeGreaterThanOrEqual(wall.y + wall.h - 1);
    for (const { x, y, r } of [sign, moon, ...trees]) {
      expect(x - r).toBeGreaterThanOrEqual(0);
      expect(x + r).toBeLessThanOrEqual(width);
      expect(y - r).toBeGreaterThanOrEqual(0);
    }
    if (door) expect(door.x + door.w).toBeLessThanOrEqual(width);
    // What everybody wants can be seen and touched, and neither it nor the moon covers a window.
    expect(sign.r).toBeGreaterThanOrEqual(20);
    if (sign.hasPost) expect(sign.x + sign.r).toBeLessThan(wall.x);
    else expect(sign.y + sign.r).toBeLessThan(corner.y + cell.h * 0.08);
    expect(moon.x + moon.r < corner.x || moon.y + moon.r < corner.y + 4).toBe(true);
    if (sign.hasPost) expect(Math.hypot(sign.x - moon.x, sign.y - moon.y)).toBeGreaterThan(sign.r + moon.r);
  });
});
