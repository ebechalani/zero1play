import { deflateSync } from 'fflate';
import { crc32 } from 'node:zlib';
import { zActivity, zMission, zResource, zSequence, type Activity, type FileRef, type Mime, type Mission, type Resource, type Sequence } from '../schema/index.ts';
import { sha256, toBytes, type Bytes } from '../util/hash.ts';

/* Small files and documents, honest and hostile. Used by tests only. */

export const NOW = '2026-05-20T10:00:00.000Z';
export const text = (value: string): Bytes => toBytes(new TextEncoder().encode(value));
/** One byte per character, for headers of media files. */
export const raw = (value: string): Bytes => Uint8Array.from(value, (character) => character.charCodeAt(0));
export const join = (...parts: Uint8Array[]): Bytes => {
  const all = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
};
const number = (bytes: number, value: number, little: boolean): Bytes =>
  Uint8Array.from({ length: bytes }, (_, i) => (value / 256 ** (little ? i : bytes - 1 - i)) & 0xff);
export const big = (bytes: number, value: number) => number(bytes, value, false);
export const little = (bytes: number, value: number) => number(bytes, value, true);

/** A picture that says how large it is and has no pixels, which is all we look at. */
export const png = (width = 4, height = 3): Bytes => join(raw('\x89PNG\r\n\x1a\n'), big(4, 13), raw('IHDR'), big(4, width), big(4, height), raw('\x08\x06\0\0\0'));
export const svg = (content = '<circle r="5"/>'): Bytes => text(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">${content}</svg>`);
/** A sound of a few samples. The seed makes different sounds. */
export const wav = (seed: number): Bytes =>
  join(raw('RIFF'), little(4, 40), raw('WAVEfmt '), little(4, 16), little(2, 1), little(2, 1), little(4, 8000), little(4, 8000), little(2, 1), little(2, 8), raw('data'), little(4, 4), little(4, seed));

/** Files on a pretend device. */
export function createDevice() {
  const stored = new Map<string, Bytes>();
  return {
    async add(bytes: Bytes, mime: Mime): Promise<FileRef> {
      const hash = await sha256(bytes);
      stored.set(hash, bytes);
      return { hash, mime, bytes: bytes.length };
    },
    readFile: async ({ hash }: FileRef) => {
      const bytes = stored.get(hash);
      return bytes && { bytes };
    },
  };
}

export const resource = (id: string, more: object = {}): Resource =>
  zResource.parse({ id, version: 1, kind: 'animal', name: { en: id, ar: `${id} (ar)` }, category: 'animals', createdAt: NOW, updatedAt: NOW, ...more });
export const activity = (id: string, more: object = {}): Activity =>
  zActivity.parse({
    schema: 1, id, version: 2, engine: { id: 'memory', version: '1.0.0' }, title: { en: `Game ${id}` }, config: { items: [] },
    origin: 'teacher', createdAt: NOW, updatedAt: NOW, ...more,
  });
export const lesson = (id: string, activityIds: string[], more: object = {}): Sequence =>
  zSequence.parse({ schema: 1, id, version: 1, title: { en: `Lesson ${id}` }, steps: activityIds.map((activityId) => ({ activityId })), createdAt: NOW, updatedAt: NOW, ...more });
/** Games one after the other, and an end. */
export const story = (id: string, activityIds: string[], more: object = {}): Mission =>
  zMission.parse({
    schema: 1, id, version: 1, title: { en: `Story ${id}` }, createdAt: NOW, updatedAt: NOW, startId: activityIds.length > 0 ? 'game-0' : 'end',
    scenes: [
      ...activityIds.map((activityId, index) => ({ id: `game-${index}`, type: 'activity', activityId, next: index + 1 < activityIds.length ? `game-${index + 1}` : 'end' })),
      { id: 'end', type: 'ending', text: { en: 'The end' } },
    ],
    ...more,
  });

export interface ZipItem {
  name: string;
  content: Uint8Array | string;
  /** Deflated content that was prepared elsewhere. */
  packed?: Uint8Array;
  method?: number;
  flags?: number;
  /** Sizes and checksums can be wrong. */
  size?: number;
  crc?: number;
  /** Uses the content of an earlier item, like bombs that repeat themselves. */
  sameAs?: number;
}

/** A ZIP writer that writes whatever it is told, true or not. */
export function zip(items: ZipItem[], { count = items.length, comment = '' } = {}): Bytes {
  const files: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  const offsets: number[] = [];
  let at = 0;
  for (const item of items) {
    const content = typeof item.content === 'string' ? text(item.content) : item.content;
    const { method = 8, flags = 0, size = content.length, crc = crc32(content) } = item;
    const packed = item.packed ?? (method === 8 ? deflateSync(content) : content);
    const name = text(item.name);
    const about = join(little(2, 20), little(2, flags), little(2, method), little(4, 0), little(4, crc), little(4, packed.length), little(4, size), little(2, name.length), little(2, 0));
    offsets.push(item.sameAs === undefined ? at : offsets[item.sameAs]);
    if (item.sameAs === undefined) {
      const file = join(raw('PK\x03\x04'), about, name, packed);
      files.push(file);
      at += file.length;
    }
    directory.push(join(raw('PK\x01\x02'), little(2, 20), about, little(2, 0), little(2, 0), little(2, 0), little(4, 0), little(4, offsets.at(-1)!), name));
  }
  const list = join(...directory);
  const end = join(raw('PK\x05\x06'), little(4, 0), little(2, count), little(2, count), little(4, list.length), little(4, at), little(2, comment.length), raw(comment));
  return join(...files, list, end);
}
