import { describe, expect, it } from 'vitest';
import { HOME_LAND, HOME_PLACES, homeLandSvg, homePlace } from './drawings.ts';

const drawings = [...HOME_LAND.map((id) => [id, homeLandSvg(id)] as const), ...HOME_PLACES.flatMap((id) => homePlace(id).pieces.map((piece, i) => [`${id} ${piece.name ?? i}`, piece.svg] as const))];

describe('drawings of the home screen', () => {
  it.each(drawings)('%s is a clean picture without words', (_, svg) => {
    expect(svg.startsWith('<svg ')).toBe(true);
    expect(svg).not.toMatch(/NaN|undefined|<text|<image/);
  });

  it('stays light: with logo, Zero and One, the first view has to fit into 300 KB', () => {
    expect(drawings.reduce((sum, [, svg]) => sum + svg.length, 0)).toBeLessThan(210_000);
  });

  it('keeps every piece inside of its place', () => {
    for (const id of HOME_PLACES) {
      for (const { x, y, w, h } of homePlace(id).pieces) {
        expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
        expect(Math.max(x + w, y + h)).toBeLessThanOrEqual(1.001);
      }
    }
  });
});
