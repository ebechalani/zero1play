/* Looks inside MP4 and WebM files, where only the list of tracks tells sound from video. */

type Tracks = 'audio' | 'video' | null;

/** The answer is near the start, or behind one large box. Files with millions of tiny ones only waste our time. */
const MAX_BOXES = 10_000;

const textAt = (bytes: Uint8Array, from: number, length: number) => String.fromCharCode(...bytes.subarray(from, from + length));

interface Box {
  type: string;
  start: number;
  end: number;
}

/** What an MP4 file contains, or null when it is something else in the same container, such as a HEIC photo. */
export function mp4Tracks(bytes: Uint8Array): Tracks {
  const brand = textAt(bytes, 8, 4);
  // Songs can carry their cover as a video track; the brand says what the file is meant to be.
  if (brand === 'M4A ' || brand === 'M4B ') return 'audio';
  // QuickTime looks alike, but few browsers play it.
  if (brand === 'qt  ') return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  let seen = 0;
  function* boxes(start: number, end: number): Generator<Box> {
    let at = start;
    while (at + 8 <= end && seen++ < MAX_BOXES) {
      const long = view.getUint32(at) === 1 && at + 16 <= end;
      const size = long ? Number(view.getBigUint64(at + 8)) : view.getUint32(at) || end - at;
      if (size < 8) return;
      yield { type: textAt(bytes, at + 4, 4), start: at + (long ? 16 : 8), end: Math.min(at + size, end) };
      at += size;
    }
  }
  function* inside(parents: Iterable<Box>, type: string): Generator<Box> {
    for (const parent of parents) for (const box of boxes(parent.start, parent.end)) if (box.type === type) yield box;
  }

  const file = { type: 'file', start: 0, end: bytes.length };
  const handlers = [...inside(inside(inside(inside([file], 'moov'), 'trak'), 'mdia'), 'hdlr')].map((box) => textAt(bytes, box.start + 8, 4));
  return handlers.includes('vide') ? 'video' : handlers.includes('soun') ? 'audio' : null;
}

const EBML = { header: 0x1a45dfa3, docType: 0x4282, segment: 0x18538067, tracks: 0x1654ae6b, track: 0xae, trackType: 0x83 };

interface Element {
  id: number;
  start: number;
  end: number;
}

/** What a WebM file contains, or null for Matroska files that browsers do not play. */
export function webmTracks(bytes: Uint8Array): Tracks {
  let seen = 0;
  function* elements(start: number, end: number): Generator<Element> {
    let at = start;
    while (at < end && seen++ < MAX_BOXES) {
      // Leading zeros of the first byte give the length of the number that starts there.
      const idLength = Math.clz32(bytes[at]) - 23;
      const sizeAt = at + idLength;
      const sizeLength = Math.clz32(bytes[sizeAt]) - 23;
      const contentAt = sizeAt + sizeLength;
      if (idLength > 4 || sizeLength > 8 || contentAt > end) return;
      let id = 0;
      for (let i = at; i < sizeAt; i++) id = id * 256 + bytes[i];
      let size = bytes[sizeAt] & (0xff >> sizeLength);
      let known = size !== 0xff >> sizeLength;
      for (let i = sizeAt + 1; i < contentAt; i++) {
        size = size * 256 + bytes[i];
        known ||= bytes[i] !== 0xff;
      }
      // Recorders do not know the length in advance and write all ones: until the end.
      const contentEnd = known ? Math.min(contentAt + size, end) : end;
      yield { id, start: contentAt, end: contentEnd };
      at = contentEnd;
    }
  }
  function* inside(parents: Iterable<Element>, id: number): Generator<Element> {
    for (const parent of parents) for (const element of elements(parent.start, parent.end)) if (element.id === id) yield element;
  }

  const file = { id: 0, start: 0, end: bytes.length };
  const [docType] = inside(inside([file], EBML.header), EBML.docType);
  if (!docType || !/^webm\0*$/.test(textAt(bytes, docType.start, Math.min(docType.end - docType.start, 20)))) return null;
  const [tracks] = inside(inside([file], EBML.segment), EBML.tracks);
  if (!tracks) return null;
  const types = [...inside(inside([tracks], EBML.track), EBML.trackType)].map((element) => bytes[element.end - 1]);
  return types.includes(1) ? 'video' : types.includes(2) ? 'audio' : null;
}
