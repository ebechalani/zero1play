import { Inflate, zipSync, type Zippable } from 'fflate';
import type { Bytes } from '../util/hash.ts';
import { Zero1FileError } from './errors.ts';

/** What a foreign file may cost us. Checked before anything is unpacked, and again while unpacking. */
export interface FileLimits {
  /** Size of the file, and also of everything inside it once unpacked. */
  totalBytes: number;
  /** Number of files inside. */
  entries: number;
  /** Size of the largest picture, sound or film. */
  entryBytes: number;
  /** Size of the largest document. Once it is read, it takes many times its size in memory. */
  jsonBytes: number;
  /**
   * How many times larger something may get when it is unpacked. Pictures and
   * activities stay below 20, a thousand copies of one activity below 160, and
   * bombs reach 1000.
   */
  ratio: number;
}

interface Entry {
  method: number;
  encrypted: boolean;
  crc: number;
  packed: number;
  size: number;
  header: number;
}

export interface ZipArchive {
  names: string[];
  read(name: string): Bytes;
}

const LOCAL_HEADER = 0x04034b50;
const DIRECTORY_HEADER = 0x02014b50;
const DIRECTORY_END = 0x06054b50;
const STORED = 0;
const DEFLATED = 8;
/** Packed bytes to unpack at a time. They cannot become more than 4 MB. */
const STEP = 4096;
/** Our own names have up to 70 letters. Of others we keep enough to see that they are not ours. */
const MAX_NAME = 200;

/** Opens a ZIP file from anywhere. Nothing is unpacked before `read`. */
export function openZip(input: Uint8Array, limits: FileLimits): ZipArchive {
  // A plain view, because Node's Buffer has a slice() that does not copy.
  const bytes = new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  if (bytes.length === 0) throw new Zero1FileError('empty', 'The file has no content at all');
  if (bytes.length < 4 || view.getUint32(0, true) !== LOCAL_HEADER) throw new Zero1FileError('not-a-zero1-file', 'Not a ZIP file');
  if (bytes.length > limits.totalBytes) throw new Zero1FileError('too-big', `The file has ${bytes.length} bytes`);

  const { entries, start } = readDirectory(bytes, view, limits);
  return {
    names: [...entries.keys()],
    read(name) {
      const entry = entries.get(name);
      if (!entry) throw new Zero1FileError('damaged', `${name} is missing`);
      if (entry.encrypted || (entry.method !== STORED && entry.method !== DEFLATED)) {
        throw new Zero1FileError('not-a-zero1-file', `${name} is packed in a way we never use`);
      }
      const { header, packed, size, crc } = entry;
      if (header + 30 > start || view.getUint32(header, true) !== LOCAL_HEADER) throw new Zero1FileError('damaged', `${name} is not where it should be`);
      const from = header + 30 + view.getUint16(header + 26, true) + view.getUint16(header + 28, true);
      if (from + packed > start) throw new Zero1FileError('damaged', `${name} is cut off`);
      const content = entry.method === STORED ? bytes.slice(from, from + packed) : unpack(bytes.subarray(from, from + packed), size, name);
      if (content.length !== size || crc32(content) !== crc) throw new Zero1FileError('damaged', `${name} has changed since it was packed`);
      return content;
    },
  };
}

function readDirectory(bytes: Uint8Array, view: DataView, limits: FileLimits): { entries: Map<string, Entry>; start: number } {
  const end = findDirectoryEnd(view);
  const count = view.getUint16(end + 10, true);
  const start = view.getUint32(end + 16, true);
  if (count > limits.entries) throw new Zero1FileError('too-big', `There are ${count} files inside`);
  if (start + view.getUint32(end + 12, true) !== end) throw new Zero1FileError('damaged', 'The list of contents is not where it should be');

  const entries = new Map<string, Entry>();
  let total = 0;
  let at = start;
  for (let i = 0; i < count; i++) {
    if (at + 46 > end || view.getUint32(at, true) !== DIRECTORY_HEADER) throw new Zero1FileError('damaged', 'The list of contents is broken');
    const nameEnd = at + 46 + view.getUint16(at + 28, true);
    // Our own names are plain ASCII. Anything else will not match one, however it is decoded.
    const name = String.fromCharCode(...bytes.subarray(at + 46, Math.min(nameEnd, at + 46 + MAX_NAME)));
    const entry: Entry = {
      encrypted: (view.getUint16(at + 8, true) & 1) === 1,
      method: view.getUint16(at + 10, true),
      crc: view.getUint32(at + 16, true),
      packed: view.getUint32(at + 20, true),
      size: view.getUint32(at + 24, true),
      header: view.getUint32(at + 42, true),
    };
    if (entries.has(name)) throw new Zero1FileError('unsafe', `${name.slice(0, 100)} is in there twice`);
    total += entry.size;
    if (entry.size > (name.endsWith('.json') ? limits.jsonBytes : limits.entryBytes) || total > limits.totalBytes) throw new Zero1FileError('too-big', `Unpacking takes ${total} bytes or more`);
    if (entry.size > entry.packed * limits.ratio) throw new Zero1FileError('too-big', `${name.slice(0, 100)} grows from ${entry.packed} to ${entry.size} bytes`);
    entries.set(name, entry);
    at = nameEnd + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  // Other programs might see content here that we do not.
  if (at !== end) throw new Zero1FileError('damaged', 'The list of contents is longer or shorter than it says');
  return { entries, start };
}

/** The directory is at the end of the file, before a comment of up to 64 KB. */
function findDirectoryEnd(view: DataView): number {
  const last = view.byteLength - 22;
  for (let at = last; at >= Math.max(0, last - 0xffff); at--) {
    if (view.getUint32(at, true) === DIRECTORY_END && at + 22 + view.getUint16(at + 20, true) === view.byteLength) return at;
  }
  throw new Zero1FileError('damaged', 'The end of the file is missing');
}

/** Unpacks in small steps, so a file that lies about its size is caught before it fills the memory. */
function unpack(packed: Uint8Array, size: number, name: string): Bytes {
  const out = new Uint8Array(size);
  let written = 0;
  const stream = new Inflate((chunk) => {
    // One changed bit is enough for that, so nobody is accused of anything.
    if (written + chunk.length > size) throw new Zero1FileError('damaged', `${name} is larger than it claims`);
    out.set(chunk, written);
    written += chunk.length;
  });
  try {
    for (let at = 0; at < packed.length; at += STEP) stream.push(packed.subarray(at, at + STEP), at + STEP >= packed.length);
  } catch (error) {
    if (error instanceof Zero1FileError) throw error;
    throw new Zero1FileError('damaged', `${name} cannot be unpacked: ${String(error)}`);
  }
  return out.subarray(0, written);
}

const CRC_TABLE = Int32Array.from({ length: 256 }, (_, byte) => {
  let crc = byte;
  for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  return crc;
});

function crc32(bytes: Uint8Array): number {
  let crc = -1;
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return ~crc >>> 0;
}

/** Makes a ZIP file with the entries in the given order. The same content always gives the same bytes. */
export function makeZip(entries: { name: string; bytes: Uint8Array; compress: boolean }[]): Bytes {
  const files: Zippable = {};
  for (const { name, bytes, compress } of entries) files[name] = [bytes, { level: compress ? 6 : 0 }];
  return zipSync(files, { mtime: new Date(1980, 0, 1) });
}
