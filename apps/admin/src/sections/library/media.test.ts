import { describe, expect, it } from 'vitest';
import { isWhole, lightest, sizeProblem } from './media.ts';

const bytes = (...parts: (string | number[])[]) => Uint8Array.from(parts.flatMap((part) => (typeof part === 'string' ? [...part].map((letter) => letter.charCodeAt(0)) : part)));
const png = (...chunks: [string, number][]) =>
  bytes([0x89], 'PNG\r\n', [0x1a, 0x0a], ...chunks.flatMap(([name, length]) => [[0, 0, 0, length], name, Array<number>(length).fill(7), [1, 2, 3, 4]]));

describe('a file that was cut off', () => {
  it('is noticed in a PNG', () => {
    const whole = png(['IHDR', 13], ['IDAT', 40], ['IEND', 0]);
    expect(isWhole(whole, 'image/png')).toBe(true);
    expect(isWhole(whole.slice(0, 60), 'image/png')).toBe(false);
    expect(isWhole(png(['IHDR', 13], ['IDAT', 40]), 'image/png')).toBe(false);
  });
  it('is noticed in a photo, although its small preview is complete', () => {
    const preview = [0xff, 0xe1, 0, 10, 0xff, 0xd8, 1, 2, 3, 4, 0xff, 0xd9];
    const start = [0xff, 0xd8, ...preview, 0xff, 0xda, 0, 2, 5, 6, 7, 8];
    expect(isWhole(bytes([...start, 0xff, 0xd9]), 'image/jpeg')).toBe(true);
    expect(isWhole(bytes(start), 'image/jpeg')).toBe(false);
  });
  it('is noticed in a WebP', () => {
    expect(isWhole(bytes('RIFF', [8, 0, 0, 0], 'WEBP1234'), 'image/webp')).toBe(true);
    expect(isWhole(bytes('RIFF', [90, 0, 0, 0], 'WEBP1234'), 'image/webp')).toBe(false);
  });
});

describe('a picture that is made smaller', () => {
  /** Files weigh what is given here. Without a weight for WebP, the browser writes a PNG instead, like Safari. */
  const canvas = (weights: Record<string, number>, alpha = 255) =>
    ({
      width: 1,
      height: 2,
      toBlob: (done: BlobCallback, asked: string) => {
        const type = asked in weights ? asked : 'image/png';
        done(new Blob(['x'.repeat(weights[type])], { type }));
      },
      getContext: () => ({ getImageData: () => ({ data: [1, 2, 3, 255, 1, 2, 3, alpha] }) }),
    }) as unknown as HTMLCanvasElement;
  const typeOf = async (...given: Parameters<typeof canvas>) => (await lightest(canvas(...given))).type;

  it('is a WebP where the browser can write one', async () => {
    expect(await typeOf({ 'image/webp': 5, 'image/png': 30, 'image/jpeg': 4 })).toBe('image/webp');
  });
  it('is a JPEG in Safari, unless a PNG is lighter or something in it is see-through', async () => {
    expect(await typeOf({ 'image/png': 30, 'image/jpeg': 4 })).toBe('image/jpeg');
    expect(await typeOf({ 'image/png': 3, 'image/jpeg': 4 })).toBe('image/png');
    expect(await typeOf({ 'image/png': 30, 'image/jpeg': 4 }, 120)).toBe('image/png');
    // Nobody can see through the single pixels of 254 that its engine leaves in a photo.
    expect(await typeOf({ 'image/png': 30, 'image/jpeg': 4 }, 254)).toBe('image/jpeg');
  });
});

describe('the size of a picture', () => {
  const file = { hash: 'a'.repeat(64), mime: 'image/png' as const, bytes: 90_000 };
  it('asks more of a background than of an apple', () => {
    expect(sizeProblem({ ...file, width: 640, height: 480 }, 'object')).toBeNull();
    expect(sizeProblem({ ...file, width: 640, height: 480 }, 'background')).toBe('small');
  });
  it('notices photos that are far too large, and heavy drawings', () => {
    expect(sizeProblem({ ...file, width: 6000, height: 4000 }, 'object')).toBe('big');
    expect(sizeProblem({ ...file, mime: 'image/svg+xml', width: 60, height: 60 }, 'object')).toBeNull();
    expect(sizeProblem({ ...file, mime: 'image/svg+xml', bytes: 5_000_000 }, 'object')).toBe('heavy');
  });
});
