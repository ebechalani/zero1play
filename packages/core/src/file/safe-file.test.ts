import { describe, expect, it } from 'vitest';
import { LANGS } from '../lang.ts';
import { sha256 } from '../util/hash.ts';
import { png, svg, text, wav } from './fixtures.ts';
import { FILE_PROBLEM_MESSAGES, makeSafeFile } from './safe-file.ts';

describe('makeSafeFile', () => {
  it('names a file by its content and measures pictures', async () => {
    const picture = png(640, 480);
    expect(await makeSafeFile(picture)).toEqual({ ok: true, file: { hash: await sha256(picture), bytes: picture, mime: 'image/png', width: 640, height: 480, removed: [] } });
    const sound = wav(1);
    expect(await makeSafeFile(sound)).toEqual({ ok: true, file: { hash: await sha256(sound), bytes: sound, mime: 'audio/wav', removed: [] } });
  });
  it('cleans an SVG and names it by what is left', async () => {
    const clean = svg('<g/>');
    expect(await makeSafeFile(clean)).toMatchObject({ ok: true, file: { bytes: clean, removed: [] } });
    expect(await makeSafeFile(svg('<g onclick="alert(1)"/>'))).toEqual({
      ok: true,
      file: { hash: await sha256(clean), bytes: clean, mime: 'image/svg+xml', width: 10, height: 10, removed: ['onclick'] },
    });
  });
  it.each([
    ['an unknown type', text('<html></html>'), 'unknown-type'],
    ['a picture without a size', png(0, 0), 'broken'],
    ['a picture with too many pixels', png(10_000, 10_000), 'too-many-pixels'],
    ['an SVG that is not well-formed', text('<svg xmlns="http://www.w3.org/2000/svg"><g>'), 'broken'],
    ['an SVG in no known encoding', text('<svg/>').map((byte, i) => (i === 5 ? 0xff : byte)), 'unknown-type'],
  ] as const)('explains why it refuses %s', async (_, bytes, reason) => {
    expect(await makeSafeFile(bytes)).toEqual({ ok: false, reason });
    for (const lang of LANGS) expect(FILE_PROBLEM_MESSAGES[reason][lang]).toBeTruthy();
  });
});
