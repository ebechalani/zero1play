import { z } from 'zod';
import { summarizePack } from '../content/builder.ts';
import type { PackFile } from '../content/types.ts';
import type { Lang } from '../lang.ts';
import { packSigningPayload, zPackManifest, zPackSummary, type Mime, type PackManifest, type PackSummary } from '../schema/index.ts';
import type { StoredBlob } from '../storage/types.ts';
import { sha256, verifyText, type Bytes, type TrustedKeys } from '../util/hash.ts';
import { Zero1FileError } from './errors.ts';
import { check, fileNameFor, FORMAT_VERSION, openZero1File, writeZero1File, type NewFile, type ReadFile } from './format.ts';
import { parseForeignJson } from './safe-json.ts';
import { sniffMime } from './sniff.ts';
import { sanitizeSvg } from './svg-safe.ts';
import { decodeXml } from './xml.ts';
import type { FileLimits } from './zip.ts';

const MB = 1024 * 1024;
/** Room for the largest pack there can be: 60 000 files, and the two documents. */
export const PACK_FILE_LIMITS: Readonly<FileLimits> = { totalBytes: 500 * MB, entries: 60_002, entryBytes: 200 * MB, jsonBytes: 100 * MB, ratio: 200 };

const zPackFileManifest = z.object({
  format: z.literal('zero1.pack'),
  formatVersion: z.literal(FORMAT_VERSION),
  summary: zPackSummary,
});

export interface WritePackFileInput {
  summary: PackSummary;
  /** The manifest of the pack exactly as it was published, because its signature covers every byte. */
  manifestBytes: Bytes;
  readFile: ReadFile;
  /** Language of the file name. */
  lang?: Lang;
}

/** Puts a published pack into a .zero1pack file, for devices without internet. */
export async function writePackFile({ summary, manifestBytes, readFile, lang = 'en' }: WritePackFileInput): Promise<{ bytes: Bytes; fileName: string }> {
  if ((await sha256(manifestBytes)) !== summary.manifest.hash) throw new Error(`This is not the manifest of version ${summary.version} of the pack "${summary.id}"`);
  const manifest = zPackManifest.parse(JSON.parse(new TextDecoder().decode(manifestBytes)));
  const files: NewFile['files'] = [];
  for (const file of manifest.files) {
    const bytes = (await readFile(file))?.bytes;
    if (!bytes || (await sha256(bytes)) !== file.hash) throw new Error(`The file ${file.hash} of the pack "${summary.id}" is missing or damaged`);
    files.push({ hash: file.hash, mime: file.mime, bytes });
  }
  const about = zPackFileManifest.parse({ format: 'zero1.pack', formatVersion: FORMAT_VERSION, summary });
  return {
    bytes: writeZero1File({ manifest: about, content: manifestBytes, files }, PACK_FILE_LIMITS),
    fileName: fileNameFor(summary.name, lang, 'zero1.pack', `_v${summary.version}`),
  };
}

export interface ReadPackFileOptions {
  trustedKeys: TrustedKeys;
  limits?: Partial<FileLimits>;
}

/**
 * Reads a .zero1pack file that may come from anybody. `trusted` tells whether it
 * is a genuine pack, signed with a key this app knows. Never install one that is
 * not. Throws a `Zero1FileError` when the file cannot be used.
 */
export async function readPackFile(bytes: Uint8Array, { trustedKeys, limits }: ReadPackFileOptions): Promise<PackFile> {
  const opened = openZero1File(bytes, { ...PACK_FILE_LIMITS, ...limits });
  if (opened.format !== 'zero1.pack') throw new Zero1FileError('not-a-zero1-file', 'This is an activity');
  const { summary: claimed } = check(zPackFileManifest, opened.manifest, 'manifest');
  const { signature } = claimed;
  const { hash } = claimed.manifest;
  const manifestBytes = opened.readContent();
  if ((await sha256(manifestBytes)) !== hash) throw new Zero1FileError('damaged', 'The content has changed since it was published');
  const trusted = await verifyText(packSigningPayload(claimed), signature, trustedKeys);
  const manifest = readManifest(manifestBytes, claimed, trusted);

  opened.expectFiles(manifest.files);
  const files = new Map<string, StoredBlob>();
  for (const file of manifest.files) {
    const content = await opened.readFile(file);
    if (!isWhatItClaims(content, file.mime)) throw new Zero1FileError('unsafe', `The file ${file.hash} is not a harmless ${file.mime}`);
    files.set(file.hash, { bytes: content, mime: file.mime });
  }
  // The signature covers the manifest only, so the rest of the summary is made from there.
  const summary = summarizePack(manifest, { hash, bytes: manifestBytes.length }, signature);
  return { summary, manifest, manifestBytes, files, trusted };
}

function readManifest(bytes: Bytes, claimed: PackSummary, trusted: boolean): PackManifest {
  const parsed = zPackManifest.safeParse(parseForeignJson(bytes));
  if (!parsed.success) {
    // What the publisher signed is right. When it makes no sense here, this app is too old for it.
    throw new Zero1FileError(trusted ? 'newer-format' : 'damaged', `The content is not valid: ${parsed.error.issues[0].message.slice(0, 200)}`);
  }
  const { id, version } = parsed.data;
  if (id !== claimed.id || version !== claimed.version) throw new Zero1FileError('unsafe', 'The content belongs to another pack');
  return parsed.data;
}

/** The files of a pack cannot be cleaned, because its signature covers them as they are. */
function isWhatItClaims(bytes: Bytes, mime: Mime): boolean {
  if (sniffMime(bytes) !== mime) return false;
  if (mime !== 'image/svg+xml') return true;
  const cleaned = sanitizeSvg(decodeXml(bytes) ?? '');
  return cleaned.ok && cleaned.removed.length === 0;
}
