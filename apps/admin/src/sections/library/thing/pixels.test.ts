import { describe, expect, it } from 'vitest';
import { readPixels, type Rgb } from './pixels.ts';

const WHITE: Rgb = [255, 255, 255];
const INK: Rgb = [30, 42, 90];
const SIDE = 20;

/** A disc of one colour, or a whole square. */
function picture([r, g, b]: Rgb, isDisc = true) {
  const data = new Uint8ClampedArray(SIDE * SIDE * 4);
  for (let i = 0; i < SIDE * SIDE; i++) {
    const [x, y] = [(i % SIDE) - 9.5, Math.floor(i / SIDE) - 9.5];
    data.set([r, g, b, isDisc && Math.hypot(x, y) > 8 ? 0 : 255], i * 4);
  }
  return readPixels(data, SIDE, SIDE);
}

describe('seeing a picture on a ground', () => {
  it('loses a white cloud on white, and finds it on dark ground', () => {
    const cloud = picture([250, 252, 255]);
    expect(cloud.seenOn(WHITE)).toBe(0);
    expect(cloud.seenOn(INK)).toBe(1);
  });
  it('loses a dark thing at night', () => {
    expect(picture([40, 28, 24]).seenOn(INK)).toBe(0);
    expect(picture([40, 28, 24]).seenOn(WHITE)).toBe(1);
  });
  it('sees a yellow banana on white, because of its colour', () => expect(picture([250, 204, 21]).seenOn(WHITE)).toBe(1));
});

describe('what a picture is', () => {
  it('knows a photo with its own ground', () => {
    expect(picture([120, 120, 120], false).isOpaque).toBe(true);
    expect(picture([120, 120, 120]).isOpaque).toBe(false);
  });
  it('knows when there is nothing', () => {
    const nothing = readPixels(new Uint8ClampedArray(4 * 4 * 4), 4, 4);
    expect(nothing.isEmpty).toBe(true);
    expect(nothing.isDark).toBe(false);
  });
  it('takes the colour of the sky, and tells night from day', () => {
    expect(picture([30, 42, 90], false)).toMatchObject({ sky: '#1e2a5a', isDark: true });
    expect(picture([224, 242, 254], false)).toMatchObject({ sky: '#e0f2fe', isDark: false });
  });
});
