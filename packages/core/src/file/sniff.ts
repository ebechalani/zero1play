import type { Mime } from '../schema/index.ts';
import { Zero1FileError } from './errors.ts';
import { isSafeLottie } from './lottie.ts';
import { parseForeignJson } from './safe-json.ts';
import { mp4Tracks, webmTracks } from './tracks.ts';
import { decodeXml } from './xml.ts';

const latin1 = (bytes: Uint8Array, from: number, length: number) => String.fromCharCode(...bytes.subarray(from, from + length));
/** Spaces, the byte order marks, and the zeros that UTF-16 puts in front of every letter. */
const BEFORE_TEXT = ' \t\r\n\0\xef\xbb\xbf\xfe\xff';

/**
 * The real type of a file, judged by its bytes and never by its name. Null for
 * everything the platform does not store. JSON only counts when it is a Lottie
 * animation without expressions and without files from elsewhere.
 */
export function sniffMime(bytes: Uint8Array): Mime | null {
  const start = latin1(bytes, 0, 64);
  if (start.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
  if (start.startsWith('\xff\xd8\xff')) return 'image/jpeg';
  if (/^GIF8[79]a/.test(start)) return 'image/gif';
  if (/^RIFF[^]{4}WEBP/.test(start)) return 'image/webp';
  if (/^RIFF[^]{4}WAVE/.test(start)) return 'audio/wav';
  if (start.startsWith('OggS')) return isOggAudio(bytes) ? 'audio/ogg' : null;
  if (start.startsWith('ID3') || isMp3Frame(bytes)) return 'audio/mpeg';
  if (/^[^]{4}ftyp/.test(start)) {
    const tracks = mp4Tracks(bytes);
    return tracks && `${tracks}/mp4`;
  }
  if (start.startsWith('\x1a\x45\xdf\xa3')) {
    const tracks = webmTracks(bytes);
    return tracks && `${tracks}/webm`;
  }
  const first = [...start].find((character) => !BEFORE_TEXT.includes(character));
  if (first === '<' && isSvg(decodeXml(bytes) ?? '')) return 'image/svg+xml';
  if (first === '{' && isLottie(bytes)) return 'application/json';
  return null;
}

const OGG_SOUNDS = ['OpusHead', '\x01vorbis', 'Speex   ', '\x7fFLAC'];

/** The first page holds nothing but the name of the codec, behind a table with one byte per segment. */
function isOggAudio(bytes: Uint8Array): boolean {
  const codec = latin1(bytes, 27 + bytes[26], 8);
  return OGG_SOUNDS.some((name) => codec.startsWith(name));
}

/** An MP3 without a title starts directly with sound: eleven set bits, layer three, and a possible speed. */
function isMp3Frame([sync, format, rates]: Uint8Array): boolean {
  return sync === 0xff && (format & 0xe6) === 0xe2 && (format & 0x18) !== 0x08 && rates >> 4 !== 15 && (rates & 0x0c) !== 0x0c;
}

const PROLOG = /\s*(?:<\?[^]*?\?>|<!--[^]*?-->)/y;
const SVG_ROOT = /\s*<(?:!DOCTYPE\s+)?(?:[\w.-]+:)?svg[\s/>]/y;

/** Is the outermost element an `<svg>`? A web page that merely contains one is not a picture. */
function isSvg(text: string): boolean {
  let at = 0;
  for (PROLOG.lastIndex = 0; PROLOG.test(text); ) at = PROLOG.lastIndex;
  SVG_ROOT.lastIndex = at;
  return SVG_ROOT.test(text);
}

/** Real ones have a few hundred kilobytes. JSON needs many times its size in memory. */
const MAX_LOTTIE_BYTES = 10_000_000;

function isLottie(bytes: Uint8Array): boolean {
  if (bytes.length > MAX_LOTTIE_BYTES) return false;
  try {
    return isSafeLottie(parseForeignJson(bytes));
  } catch (error) {
    if (error instanceof Zero1FileError) return false;
    throw error;
  }
}
