import type { z } from 'zod';
import { pickText, stripTashkeel, type Lang, type LocalizedText } from '../lang.ts';
import type { FileRef } from '../schema/index.ts';
import { sha256, type Bytes } from '../util/hash.ts';
import { safeFileName } from '../util/id.ts';
import { Zero1FileError } from './errors.ts';
import { parseForeignJson } from './safe-json.ts';
import { makeZip, openZip, type FileLimits, type ZipArchive } from './zip.ts';

/*
 * What .zero1 and .zero1pack files have in common. Both are ZIP files with
 *   manifest.json     what it is, and in which version of the format
 *   content.json      the activities, or the content of the pack
 *   files/<sha256>    pictures and sounds, named by their content
 */

/** For save dialogs, share sheets and file associations. */
export const ZERO1_FILE_TYPES = {
  'zero1.activity': { extension: 'zero1', mime: 'application/vnd.zero1.activity+zip' },
  'zero1.pack': { extension: 'zero1pack', mime: 'application/vnd.zero1.pack+zip' },
} as const;
export type Zero1Format = keyof typeof ZERO1_FILE_TYPES;

/** Goes up whenever apps of today could not read a file any more, for example because a schema has changed. */
export const FORMAT_VERSION = 1;

const MANIFEST = 'manifest.json';
const CONTENT = 'content.json';
const entryOf = ({ hash }: { hash: string }) => `files/${hash}`;

/** Gives the bytes of a stored file, or undefined when this device does not have it. */
export type ReadFile = (file: FileRef) => Promise<{ bytes: Uint8Array } | undefined>;

export interface OpenedFile {
  format: Zero1Format;
  manifest: unknown;
  readContent(): Bytes;
  /** Makes sure that these files are there, and nothing else. */
  expectFiles(files: { hash: string }[]): void;
  /** The content of a file, which is exactly what its hash says. */
  readFile(file: { hash: string; bytes: number }): Promise<Bytes>;
}

/** Opens a file from anywhere and makes sure that it is one of ours, in a version we understand. */
export function openZero1File(bytes: Uint8Array, limits: FileLimits): OpenedFile {
  const zip = openZip(bytes, limits);
  if (!zip.names.includes(MANIFEST)) throw new Zero1FileError('not-a-zero1-file', 'A ZIP file without a manifest');
  const manifest = parseForeignJson(zip.read(MANIFEST));
  return {
    format: formatOf(manifest),
    manifest,
    readContent: () => zip.read(CONTENT),
    expectFiles: (files) => expectEntries(zip, [MANIFEST, CONTENT, ...files.map(entryOf)]),
    async readFile(file) {
      const content = zip.read(entryOf(file));
      if (content.length !== file.bytes || (await sha256(content)) !== file.hash) throw new Zero1FileError('damaged', `${entryOf(file)} has changed`);
      return content;
    },
  };
}

function formatOf(manifest: unknown): Zero1Format {
  const { format, formatVersion } = (manifest ?? {}) as { format?: unknown; formatVersion?: unknown };
  if (typeof format !== 'string' || !format.startsWith('zero1.')) throw new Zero1FileError('not-a-zero1-file', 'The manifest belongs to something else');
  const known = (Object.keys(ZERO1_FILE_TYPES) as Zero1Format[]).find((name) => name === format);
  if (!known || (typeof formatVersion === 'number' && formatVersion > FORMAT_VERSION)) {
    throw new Zero1FileError('newer-format', `This app does not know ${format.slice(0, 40)} files after version ${FORMAT_VERSION}`);
  }
  return known;
}

function expectEntries(zip: ZipArchive, expected: string[]): void {
  const allowed = new Set(expected);
  if (allowed.size < expected.length) throw new Zero1FileError('damaged', 'A file is listed twice');
  const stranger = zip.names.find((name) => !allowed.has(name));
  if (stranger !== undefined) throw new Zero1FileError('unsafe', `Unexpected content: ${stranger.slice(0, 100)}`);
  const present = new Set(zip.names);
  const missing = expected.find((name) => !present.has(name));
  if (missing !== undefined) throw new Zero1FileError('damaged', `${missing} is missing`);
}

export interface NewFile {
  manifest: { format: Zero1Format };
  content: Bytes;
  files: { hash: string; bytes: Uint8Array; mime: string }[];
}

/** Writes a file. The same content always gives the same bytes. Throws when it is too big to be opened again. */
export function writeZero1File({ manifest, content, files }: NewFile, limits: FileLimits): Bytes {
  const bytes = makeZip([
    { name: MANIFEST, bytes: toJson(manifest), compress: true },
    { name: CONTENT, bytes: content, compress: true },
    // Photos, sounds and films are compressed already.
    ...files.map((file) => ({ name: entryOf(file), bytes: file.bytes, compress: file.mime === 'image/svg+xml' || file.mime === 'application/json' })),
  ]);
  openZip(bytes, limits);
  return bytes;
}

export function toJson(value: unknown): Bytes {
  return new TextEncoder().encode(JSON.stringify(value));
}

/** Validates foreign data. */
export function check<T>(schema: z.ZodType<T>, value: unknown, what: string): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const [{ path, message }] = result.error.issues;
  throw new Zero1FileError('damaged', `The ${what} is not valid. ${path.join('.')}: ${message}`.slice(0, 300));
}

/** A name for the file: "Farm Animals" becomes `Farm_Animals.zero1`. Works on every system, also in Arabic. */
export function fileNameFor(title: LocalizedText, lang: Lang, format: Zero1Format, suffix = ''): string {
  const plain = stripTashkeel(pickText(title, lang))
    .normalize('NFC')
    // Invisible characters can turn the order of a name around and hide what it ends in.
    .replace(/\p{Cf}/gu, '');
  const name = safeFileName(plain)
    .replace(/^[_.]+/, '')
    // Cutting a long title can leave a separator or half a character.
    .replace(/[\ud800-\udbff_.]+$/, '')
    // Windows keeps these names for devices.
    .replace(/^(?:con|prn|aux|nul|com\d|lpt\d)$/i, 'Zero1_$&');
  return `${name || 'Zero1'}${suffix}.${ZERO1_FILE_TYPES[format].extension}`;
}
