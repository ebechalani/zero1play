import { describe, expect, it } from 'vitest';
import { MIME_TYPES, type Mime } from '../schema/index.ts';
import { big, join, little, png, raw, svg, text, wav } from './fixtures.ts';
import { sniffMime } from './sniff.ts';

const box = (type: string, ...content: Uint8Array[]) => {
  const inside = join(...content);
  return join(big(4, inside.length + 8), raw(type), inside);
};
const track = (handler: string) => box('trak', box('mdia', box('hdlr', big(8, 0), raw(handler), big(12, 0))));
const mp4 = (brand: string, ...handlers: string[]) => join(box('ftyp', raw(brand), big(4, 0)), box('moov', box('mvhd', big(4, 0)), ...handlers.map(track)));

const element = (id: number[], ...content: Uint8Array[]) => {
  const inside = join(...content);
  return join(Uint8Array.from(id), Uint8Array.from([0x40 | (inside.length >> 8), inside.length & 0xff]), inside);
};
const HEADER = [0x1a, 0x45, 0xdf, 0xa3];
const SEGMENT = [0x18, 0x53, 0x80, 0x67];
const tracks = (...types: number[]) => element([0x16, 0x54, 0xae, 0x6b], ...types.map((type) => element([0xae], element([0x83], Uint8Array.of(type)))));
const docType = (name: string) => element(HEADER, element([0x42, 0x82], raw(name)));
const webm = (name: string, ...types: number[]) => join(docType(name), element(SEGMENT, tracks(...types)));

const ogg = (codec: string) => join(raw('OggS'), little(22, 0), Uint8Array.of(1, 19), raw(codec), little(11, 0));
const lottie = (more: object = {}) => text(JSON.stringify({ v: '5.7.0', fr: 30, ip: 0, op: 60, w: 100, h: 100, layers: [{ ty: 4, shapes: [] }], ...more }));
const MP3_FRAME = Uint8Array.of(0xff, 0xfb, 0x90, 0x64, 0, 0);

const SAMPLES: [name: string, bytes: Uint8Array, mime: Mime][] = [
  ['a PNG picture', png(), 'image/png'],
  ['a JPEG photo', join(raw('\xff\xd8\xff\xe0'), big(2, 16), raw('JFIF\0')), 'image/jpeg'],
  ['a WebP picture', join(raw('RIFF'), little(4, 20), raw('WEBPVP8L')), 'image/webp'],
  ['a GIF', raw('GIF89a\x01\0\x01\0'), 'image/gif'],
  ['an SVG picture', svg(), 'image/svg+xml'],
  ['a Lottie animation', lottie(), 'application/json'],
  ['an MP3 with a title', join(raw('ID3\x03\0'), big(5, 0)), 'audio/mpeg'],
  ['an MP3 without one', MP3_FRAME, 'audio/mpeg'],
  ['a song from an iPhone', mp4('M4A ', 'soun', 'vide'), 'audio/mp4'],
  ['a sound in an MP4 file', mp4('isom', 'soun'), 'audio/mp4'],
  ['a film', mp4('isom', 'soun', 'vide'), 'video/mp4'],
  ['an Opus recording', ogg('OpusHead'), 'audio/ogg'],
  ['a Vorbis sound', ogg('\x01vorbis'), 'audio/ogg'],
  ['a WAV sound', wav(1), 'audio/wav'],
  ['a WebM recording', webm('webm', 2), 'audio/webm'],
  ['a WebM film', webm('webm', 1, 2), 'video/webm'],
];

describe('sniffMime', () => {
  it.each(SAMPLES)('recognises %s', (_, bytes, mime) => {
    expect(sniffMime(bytes)).toBe(mime);
  });
  it('has a sample of every type the platform stores', () => {
    expect(new Set(SAMPLES.map(([, , mime]) => mime))).toEqual(new Set(MIME_TYPES));
  });
  it('recognises recordings that are written while they are made, without a known length', () => {
    const live = join(docType('webm'), Uint8Array.from([...SEGMENT, 0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]), tracks(2));
    expect(sniffMime(live)).toBe('audio/webm');
  });

  it.each([
    ['nothing', new Uint8Array(0)],
    ['a single byte', Uint8Array.of(0xff)],
    ['plain text', text('hello')],
    ['a web page', text('<!doctype html><html><body><script>alert(1)</script></body></html>')],
    ['a web page with a picture in it', text('<html><svg xmlns="http://www.w3.org/2000/svg"/></html>')],
    ['a web page behind a comment', text('<!-- <svg> --><html/>')],
    ['a program', raw('MZ\x90\0')],
    ['a PDF', text('%PDF-1.7')],
    ['a ZIP file', raw('PK\x03\x04')],
    ['other JSON', text('{"hello": 1}')],
    ['a film in an Ogg file', ogg('\x80theora')],
    ['a Matroska film', webm('matroska', 1)],
    ['a WebM file with subtitles only', webm('webm', 17)],
    ['a HEIC photo', mp4('heic', 'pict')],
    ['a QuickTime film', mp4('qt  ', 'vide')],
    ['a sound in the older MPEG layer 2', Uint8Array.of(0xff, 0xfd, 0x90, 0x64)],
  ])('does not accept %s', (_, bytes) => {
    expect(sniffMime(bytes)).toBeNull();
  });

  it('recognises SVG pictures however they start', () => {
    const picture = '<svg xmlns="http://www.w3.org/2000/svg"/>';
    const doctype = '<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">';
    const starts = ['', '\n  ', '\ufeff', '<?xml version="1.0"?>\n', '<!-- Generator: Adobe Illustrator -->\n', `<?xml version="1.0"?>\n<!-- a --><!-- b -->${doctype}`];
    for (const start of starts) expect(sniffMime(text(start + picture))).toBe('image/svg+xml');
    expect(sniffMime(text('<svg:svg xmlns:svg="http://www.w3.org/2000/svg"/>'))).toBe('image/svg+xml');
    const wide = new Uint8Array(new Uint16Array(Array.from(`\ufeff${picture}`, (character) => character.charCodeAt(0))).buffer);
    expect(sniffMime(wide)).toBe('image/svg+xml');
  });

  describe('for Lottie animations', () => {
    const pixel = 'data:image/png;base64,iVBORw0KGgo=';
    it.each([
      ['coordinates and easing', { layers: [{ ks: { p: { x: 1, y: 2 }, o: { k: [{ i: { x: [0.8], y: [1] }, o: { x: 0.2, y: 0 } }] } } }] }],
      ['animated coordinates', { layers: [{ ks: { p: { s: true, x: { a: 0, k: 5 }, y: { a: 0, k: 5 } } } }] }],
      ['groups of layers', { assets: [{ id: 'a', layers: [{ ty: 4 }] }], layers: [{ ty: 0, refId: 'a' }] }],
      ['embedded pictures', { assets: [{ id: 'a', w: 1, h: 1, u: '', p: pixel, e: 1 }] }],
      ['fonts of the system', { fonts: { list: [{ fName: 'Arial', fFamily: 'Arial', fPath: '' }] } }],
    ])('accepts %s', (_, more) => {
      expect(sniffMime(lottie(more))).toBe('application/json');
    });
    it.each([
      ['an expression', { layers: [{ ks: { o: { a: 0, k: 100, x: 'var $bm_rt; $bm_rt = fetch("https://example.com")' } } }] }],
      ['an expression hidden in a list', { layers: [{ ks: { o: { a: 0, k: 100, x: ['alert(1)'] } } }] }],
      ['an expression in a group of layers', { assets: [{ id: 'a', layers: [{ ks: { r: { x: 'alert(1)' } } }] }] }],
      ['a picture on a server', { assets: [{ id: 'a', u: 'https://example.com/', p: 'cow.png' }] }],
      ['a picture next to the file', { assets: [{ id: 'a', u: 'images/', p: 'cow.png', e: 0 }] }],
      ['an embedded SVG', { assets: [{ id: 'a', u: '', p: 'data:image/svg+xml;base64,PHN2Zy8+', e: 1 }] }],
      ['a font on a server', { fonts: { list: [{ fName: 'A', fPath: 'https://example.com/a.css' }] } }],
      ['no layers', { layers: null }],
      ['a text for a size', { w: '100' }],
      ['layers that contain themselves', { assets: [{ id: 'a', layers: [{ refId: 'a' }, { refId: 'b' }] }, { id: 'b', layers: [{ refId: 'a' }] }], layers: [{ refId: 'a' }] }],
      ['strange references', { layers: [{ refId: { toString: 1, valueOf: 1 } }], assets: [{ id: { toString: 1 }, p: 1 }] }],
    ])('refuses %s', (_, more) => {
      expect(sniffMime(lottie(more))).toBeNull();
    });
    it('refuses groups that repeat each other until there are billions of layers', () => {
      const assets = Array.from({ length: 30 }, (_, i) => ({ id: `${i}`, layers: Array.from({ length: 10 }, () => ({ refId: `${i + 1}` })) }));
      expect(sniffMime(lottie({ assets, layers: [{ refId: '0' }] }))).toBeNull();
    });
  });

  describe('does not get lost in', () => {
    const long = (id: number[], inside: Uint8Array) => join(Uint8Array.from([...id, 0x08]), big(4, inside.length), inside);
    const empty = (piece: Uint8Array) => join(...Array.from({ length: 20_000 }, () => piece));
    it.each([
      ['a name of a million letters', long(HEADER, long([0x42, 0x82], new Uint8Array(1_000_000).fill(0x77)))],
      ['a film of empty boxes', join(box('ftyp', raw('isom')), empty(box('free')), box('moov', track('vide')))],
      ['a recording of empty elements', join(docType('webm'), long(SEGMENT, join(empty(element([0xec])), tracks(2))))],
    ])('%s', (_, bytes) => {
      expect(sniffMime(bytes)).toBeNull();
    });
  });

  it('never fails, wherever a file is cut off', () => {
    for (const [, bytes] of SAMPLES) for (let length = 0; length < bytes.length; length++) expect(() => sniffMime(bytes.subarray(0, length))).not.toThrow();
  });
});
