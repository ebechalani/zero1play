import type { Mime } from '../schema/index.ts';
import { decodeXml, readXml, XmlError } from './xml.ts';

export interface ImageSize {
  width: number;
  height: number;
}

/**
 * The largest photo we accept. Phones take smaller ones unless told otherwise,
 * and a browser needs 200 MB of memory to show it. A file of a few kilobytes can
 * claim a thousand times as much.
 */
export const MAX_PIXELS = 50_000_000;

const latin1 = (bytes: Uint8Array, from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));

/**
 * The natural size of a picture, the right way up. For an SVG without a size it
 * is that of its viewBox. Null when the file does not say, is broken, or is not a
 * picture.
 */
export function imageSize(bytes: Uint8Array, mime: Mime): ImageSize | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  try {
    const size = readSize(bytes, view, mime);
    return size && [size.width, size.height].every((side) => side > 0 && Number.isFinite(side)) ? size : null;
  } catch (error) {
    // The file ends in the middle of its own header.
    if (error instanceof RangeError) return null;
    throw error;
  }
}

function readSize(bytes: Uint8Array, view: DataView, mime: Mime): ImageSize | null {
  switch (mime) {
    case 'image/png':
      return latin1(bytes, 12, 16) === 'IHDR' ? { width: view.getUint32(16), height: view.getUint32(20) } : null;
    case 'image/gif':
      return { width: view.getUint16(6, true), height: view.getUint16(8, true) };
    case 'image/jpeg':
      return jpegSize(bytes, view);
    case 'image/webp':
      return webpSize(bytes, view);
    case 'image/svg+xml':
      return svgSize(decodeXml(bytes) ?? '');
    default:
      return null;
  }
}

function jpegSize(bytes: Uint8Array, view: DataView): ImageSize | null {
  let turned = false;
  for (let at = 2; bytes[at] === 0xff; ) {
    const marker = bytes[at + 1];
    if (marker === 0xff) {
      at++; // Padding.
      continue;
    }
    // Markers C0 to CF start a frame, except for three that hold tables.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      const height = view.getUint16(at + 5);
      const width = view.getUint16(at + 7);
      return turned ? { width: height, height: width } : { width, height };
    }
    const end = at + 2 + view.getUint16(at + 2);
    if (marker === 0xe1 && latin1(bytes, at + 4, at + 10) === 'Exif\0\0') turned = isTurned(bytes.subarray(at + 10, end));
    at = end;
  }
  return null;
}

/** Phones store a photo the way the sensor saw it, with a note that it must be turned by a quarter. */
function isTurned(exif: Uint8Array): boolean {
  const view = new DataView(exif.buffer, exif.byteOffset, exif.byteLength);
  try {
    const little = view.getUint16(0) === 0x4949;
    const directory = view.getUint32(4, little);
    const count = view.getUint16(directory, little);
    for (let i = 0; i < count; i++) {
      const entry = directory + 2 + i * 12;
      if (view.getUint16(entry, little) !== 0x0112) continue;
      const orientation = view.getUint16(entry + 8, little);
      return orientation >= 5 && orientation <= 8;
    }
  } catch {
    /* A broken note is ignored, as browsers do. */
  }
  return false;
}

function webpSize(bytes: Uint8Array, view: DataView): ImageSize | null {
  const uint24 = (at: number) => view.getUint16(at, true) + view.getUint8(at + 2) * 65536;
  switch (latin1(bytes, 12, 16)) {
    case 'VP8 ':
      if (latin1(bytes, 23, 26) !== '\x9d\x01\x2a') return null;
      return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff };
    case 'VP8L': {
      if (bytes[20] !== 0x2f) return null;
      const bits = view.getUint32(21, true);
      return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
    }
    case 'VP8X':
      return { width: uint24(24) + 1, height: uint24(27) + 1 };
    default:
      return null;
  }
}

const PIXELS_PER_UNIT: Record<string, number> = { px: 1, pt: 96 / 72, pc: 16, mm: 96 / 25.4, cm: 96 / 2.54, in: 96 };

function svgSize(text: string): ImageSize | null {
  const root = rootAttributes(text);
  const [, , boxWidth = 0, boxHeight = 0] = (root.get('viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
  const width = pixels(root.get('width'));
  const height = pixels(root.get('height'));
  if (width && height) return { width, height };
  if (!(boxWidth > 0 && boxHeight > 0)) return null;
  if (width) return { width, height: (width * boxHeight) / boxWidth };
  if (height) return { width: (height * boxWidth) / boxHeight, height };
  return { width: boxWidth, height: boxHeight };
}

function rootAttributes(text: string): Map<string, string> {
  try {
    for (const token of readXml(text)) {
      if (token.type === 'open') return new Map(token.attributes.map(({ name, value }) => [name, value]));
    }
  } catch (error) {
    if (!(error instanceof XmlError)) throw error;
  }
  return new Map();
}

/** Percentages depend on the page, so they count as not given. */
function pixels(length = ''): number | null {
  const [, value, unit = 'px'] = /^([\d.]{1,40})\s*(px|pt|pc|mm|cm|in)?$/i.exec(length.trim()) ?? [];
  return Number(value) * PIXELS_PER_UNIT[unit.toLowerCase()] || null;
}
