import { describe, expect, it } from 'vitest';
import { big, join, little, png, raw, text } from './fixtures.ts';
import { imageSize } from './image-size.ts';

const segment = (marker: number, content: Uint8Array) => join(Uint8Array.of(0xff, marker), big(2, content.length + 2), content);
const frame = (marker = 0xc0) => segment(marker, join(Uint8Array.of(8), big(2, 480), big(2, 640), Uint8Array.of(3)));
const exif = (orientation: number) =>
  segment(0xe1, join(raw('Exif\0\0MM\0\x2a'), big(4, 8), big(2, 2), join(big(2, 0x0100), big(2, 3), big(4, 1), big(4, 0)), join(big(2, 0x0112), big(2, 3), big(4, 1), big(2, orientation), big(2, 0))));
const jpeg = (...segments: Uint8Array[]) => join(raw('\xff\xd8'), ...segments, raw('\xff\xda'));
const webp = (type: string, content: Uint8Array) => join(raw('RIFF'), little(4, content.length + 12), raw(`WEBP${type}`), little(4, content.length), content);
const svgSize = (attributes: string) => imageSize(text(`<?xml version="1.0"?><!-- note --><svg xmlns="http://www.w3.org/2000/svg" ${attributes}><rect width="5" height="5"/></svg>`), 'image/svg+xml');

describe('imageSize', () => {
  it('measures PNG, GIF and WebP pictures', () => {
    expect(imageSize(png(640, 480), 'image/png')).toEqual({ width: 640, height: 480 });
    expect(imageSize(join(raw('GIF89a'), little(2, 640), little(2, 480)), 'image/gif')).toEqual({ width: 640, height: 480 });
    expect(imageSize(webp('VP8 ', join(raw('\0\0\0\x9d\x01\x2a'), little(2, 640), little(2, 480))), 'image/webp')).toEqual({ width: 640, height: 480 });
    expect(imageSize(webp('VP8L', join(raw('\x2f'), little(4, 639 | (479 << 14)))), 'image/webp')).toEqual({ width: 640, height: 480 });
    expect(imageSize(webp('VP8X', join(little(4, 0), little(3, 639), little(3, 479))), 'image/webp')).toEqual({ width: 640, height: 480 });
  });
  it('measures JPEG photos, behind other notes and in every kind of encoding', () => {
    const tables = segment(0xc4, new Uint8Array(20));
    expect(imageSize(jpeg(segment(0xe0, raw('JFIF\0')), tables, frame()), 'image/jpeg')).toEqual({ width: 640, height: 480 });
    expect(imageSize(jpeg(Uint8Array.of(0xff), frame(0xc2)), 'image/jpeg')).toEqual({ width: 640, height: 480 });
  });
  it('turns photos the way browsers show them', () => {
    expect(imageSize(jpeg(exif(1), frame()), 'image/jpeg')).toEqual({ width: 640, height: 480 });
    expect(imageSize(jpeg(exif(3), frame()), 'image/jpeg')).toEqual({ width: 640, height: 480 });
    expect(imageSize(jpeg(exif(6), frame()), 'image/jpeg')).toEqual({ width: 480, height: 640 });
    const broken = segment(0xe1, raw('Exif\0\0MM\0\x2a\xff\xff\xff\xff'));
    expect(imageSize(jpeg(broken, frame()), 'image/jpeg')).toEqual({ width: 640, height: 480 });
  });
  it.each([
    ['width="64" height="32"', 64, 32],
    ['width="64px" height="0.5in"', 64, 48],
    ['width="25.4mm" height="2.54cm" viewBox="0 0 10 10"', 96, 96],
    ['viewBox="0 0 300 150"', 300, 150],
    ['viewBox=" -5,-5 , 300 , 150 "', 300, 150],
    ['width="100%" height="100%" viewBox="0 0 300 150"', 300, 150],
    ['width="60" viewBox="0 0 300 150"', 60, 30],
    ['height="60" viewBox="0 0 300 150"', 120, 60],
  ])('measures an SVG with %s', (attributes, width, height) => {
    expect(svgSize(attributes)).toEqual({ width: expect.closeTo(width), height: expect.closeTo(height) });
  });
  it.each(['', 'width="64"', 'width="wide" height="high"', 'viewBox="0 0 0 0"', 'viewBox="a b c d"', 'viewBox="0 0 1e999 1"', 'width="1.2.3" height="5"'])('gives no size for an SVG with "%s"', (attributes) => {
    expect(svgSize(attributes)).toBeNull();
  });
  it('gives no size for damaged pictures and for sounds', () => {
    expect(imageSize(png(0, 5), 'image/png')).toBeNull();
    expect(imageSize(text('<svg width="5" height="5'), 'image/svg+xml')).toBeNull();
    expect(imageSize(raw('ID3'), 'audio/mpeg')).toBeNull();
    for (const [bytes, mime] of [[png(), 'image/png'], [jpeg(exif(6), frame()), 'image/jpeg'], [webp('VP8X', new Uint8Array(10)), 'image/webp']] as const) {
      for (let length = 0; length < bytes.length; length++) expect(() => imageSize(bytes.subarray(0, length), mime)).not.toThrow();
    }
  });
  it('is not slowed down by a size of a million characters', () => {
    expect(svgSize(`width="${'1'.repeat(1_000_000)}x" height="1${' '.repeat(1_000_000)}x"`)).toBeNull();
  });
});
