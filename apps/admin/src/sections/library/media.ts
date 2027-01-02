// Looks into files with the help of the browser: can they really be shown and played?
import { AdminError, FILE_PROBLEM_MESSAGES, type FileRef, type LocalizedText, type Mime, type ResourceKind } from '@zero1/core';
import { explain } from '../../app/errors.ts';
import type { Workspace } from '../../app/workspace.ts';
import { S } from './strings.ts';

type Bytes = Uint8Array<ArrayBuffer>;

/** Hands a file to the browser under an address that is gone afterwards. */
async function withUrl<T>(bytes: Bytes, mime: Mime, use: (url: string) => Promise<T>): Promise<T> {
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  try {
    return await use(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function loadPicture(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  return image.decode().then(() => image);
}

function lengthOf(url: string, tag: 'audio' | 'video'): Promise<number> {
  return new Promise((resolve, reject) => {
    const player = document.createElement(tag);
    player.preload = 'metadata';
    player.onloadedmetadata = () => resolve(player.duration * 1000);
    player.onerror = () => reject(new Error(player.error?.message));
    player.src = url;
  });
}

/** A download that was cut off still shows its upper half in a browser, so its end is looked for here. */
export function isWhole(bytes: Uint8Array, mime: Mime): boolean {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (mime === 'image/png') {
    // Every part tells its length: 4 bytes length, 4 bytes name, content, 4 bytes checksum.
    for (let at = 8; at + 12 <= bytes.length; at += 12 + view.getUint32(at)) if (view.getUint32(at + 4) === IEND) return true;
    return false;
  }
  if (mime === 'image/jpeg') {
    // The small preview inside a photo has an end of its own, so only the end after the last beginning counts.
    let at = 2;
    while (at + 4 <= bytes.length && bytes[at] === 0xff && bytes[at + 1] !== START_OF_SCAN) at += 2 + view.getUint16(at + 2);
    for (let i = bytes.length - 2; i >= at; i--) if (bytes[i] === 0xff && bytes[i + 1] === END_OF_IMAGE) return true;
    return false;
  }
  return mime !== 'image/webp' || view.getUint32(4, true) + 8 <= bytes.length;
}
const IEND = 0x49454e44;
const START_OF_SCAN = 0xda;
const END_OF_IMAGE = 0xd9;

/**
 * Opens the file once. The server judges only the first bytes, so half a picture would pass
 * there and stay empty in every game. Sounds and films also tell how long they are.
 */
export async function tryOut(bytes: Bytes, file: FileRef): Promise<FileRef> {
  const [family] = file.mime.split('/');
  if (family === 'application') return file;
  try {
    if (family === 'image') {
      if (!isWhole(bytes, file.mime)) throw new Error('The end is missing.');
      await withUrl(bytes, file.mime, loadPicture);
      return file;
    }
    const length = await withUrl(bytes, file.mime, (url) => lengthOf(url, family as 'audio' | 'video'));
    // Recordings of some browsers do not know their own length.
    return Number.isFinite(length) ? { ...file, durationMs: Math.round(length) } : file;
  } catch (cause) {
    throw new AdminError('invalid', `This file cannot be opened: ${String(cause)}`, ['broken']);
  }
}

/** Another attempt can help, unless the file itself is the reason. */
export const canTryAgain = (error: unknown) => !(error instanceof AdminError && ['invalid', 'too-large'].includes(error.code));

/** Why a file could not be taken in, in words that help. */
export function explainFile(error: unknown, name: string): LocalizedText {
  const reason = error instanceof AdminError ? error.details?.[0] : undefined;
  if (reason === 'broken' && /\.(mp3|m4a|wav|ogg|oga|weba|aac)$/i.test(name)) return S.soundBroken;
  if (reason === 'broken' && /\.(mp4|webm|m4v)$/i.test(name)) return S.filmBroken;
  return reason && reason in FILE_PROBLEM_MESSAGES ? FILE_PROBLEM_MESSAGES[reason as keyof typeof FILE_PROBLEM_MESSAGES] : explain(error);
}

/** Longest side in pixels: blurred below the first, only slower above the second, and what is best. */
const SIDES = { picture: [320, 2500, 1600], background: [1200, 4096, 2560] } as const;
const HEAVY = 2_000_000;
const sidesOf = (kind: ResourceKind) => (kind === 'background' ? SIDES.background : SIDES.picture);

export type SizeProblem = 'small' | 'big' | 'heavy';
/** Drawings have no pixels, so only their weight counts. */
export function sizeProblem({ mime, bytes, width = 0, height = 0 }: FileRef, kind: ResourceKind): SizeProblem | null {
  const [least, most] = sidesOf(kind);
  const side = Math.max(width, height);
  if (mime !== 'image/svg+xml' && side > 0) {
    if (side < least) return 'small';
    if (side > most) return 'big';
  }
  return bytes > HEAVY ? 'heavy' : null;
}

/** Moving pictures would stand still, and drawings are sharp in every size. */
export const canShrink = ({ mime }: FileRef) => mime === 'image/png' || mime === 'image/jpeg' || mime === 'image/webp';

/** Stores a picture once more in a sensible size. Undefined when it would not get any lighter. */
export async function makeSmaller(workspace: Workspace, file: FileRef, kind: ResourceKind): Promise<FileRef | undefined> {
  const kept = await workspace.library.fileBytes(file);
  if (!kept) throw new Error('The picture is not there.');
  const small = await shrink(kept.bytes, file, kind);
  return small.length < file.bytes ? (await workspace.upload(small, file.name ?? 'picture')).file : undefined;
}

/** The same picture in the best size. What is see-through stays see-through. */
async function shrink(bytes: Bytes, file: FileRef, kind: ResourceKind): Promise<Bytes> {
  const picture = await withUrl(bytes, file.mime, loadPicture);
  const scale = Math.min(1, sidesOf(kind)[2] / Math.max(picture.naturalWidth, picture.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.naturalWidth * scale);
  canvas.height = Math.round(picture.naturalHeight * scale);
  const pen = canvas.getContext('2d')!;
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return new Uint8Array(await (await lightest(canvas)).arrayBuffer());
}

/** The lightest file that this browser can write. */
export async function lightest(canvas: HTMLCanvasElement): Promise<Blob> {
  const written = (type: Mime) =>
    new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The browser could not write the picture.'))), type, 0.9));
  const file = await written('image/webp');
  // Safari cannot write WebP and hands over a PNG. As a PNG, a photo would be even heavier than before.
  if (file.type === 'image/webp' || !isOpaque(canvas)) return file;
  const photo = await written('image/jpeg');
  return photo.size < file.size ? photo : file;
}

function isOpaque(canvas: HTMLCanvasElement): boolean {
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
  // A photo that Safari made smaller has single pixels of 254.
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return false;
  return true;
}
