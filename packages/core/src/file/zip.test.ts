import { constants, deflateRawSync } from 'node:zlib';
import { zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import type { Zero1FileErrorCode } from './errors.ts';
import { join, raw, text, zip, type ZipItem } from './fixtures.ts';
import { makeZip, openZip, type FileLimits } from './zip.ts';

const limits: FileLimits = { totalBytes: 10_000_000, entries: 100, entryBytes: 5_000_000, jsonBytes: 1_000_000, ratio: 200 };
const story = 'Once upon a time there was a robot. '.repeat(50);
const read = (bytes: Uint8Array, name = 'a.txt') => new TextDecoder().decode(openZip(bytes, limits).read(name));
const refused = (code: Zero1FileErrorCode) => expect.objectContaining({ name: 'Zero1FileError', code });

/** Ten megabytes that unpack to ten gigabytes of zeros. That takes longer than a test may last. */
function bomb(): Uint8Array {
  const block = deflateRawSync(new Uint8Array(1_000_000), { finishFlush: constants.Z_SYNC_FLUSH });
  return join(...Array.from({ length: 10_000 }, () => block), deflateRawSync(new Uint8Array(0)));
}

describe('openZip', () => {
  it('reads stored and deflated files, whoever wrote them', () => {
    const items: ZipItem[] = [{ name: 'a.txt', content: story }, { name: 'b.txt', content: story, method: 0 }, { name: 'empty.txt', content: '' }];
    const archive = openZip(zip(items), limits);
    expect(archive.names).toEqual(['a.txt', 'b.txt', 'empty.txt']);
    expect(read(zip(items))).toBe(story);
    expect(read(zip(items), 'b.txt')).toBe(story);
    expect(read(zip(items), 'empty.txt')).toBe('');
    expect(read(zipSync({ 'a.txt': text(story) }))).toBe(story);
    expect(read(zip(items, { comment: 'made by hand' }))).toBe(story);
  });
  it('reads a Buffer and a view into a larger buffer', () => {
    const bytes = zip([{ name: 'a.txt', content: story, method: 0 }]);
    expect(read(Buffer.from(bytes))).toBe(story);
    expect(read(join(raw('before'), bytes, raw('after')).subarray(6, 6 + bytes.length))).toBe(story);
  });
  it('gives every file its own memory, so storing one does not store the whole archive', () => {
    const bytes = openZip(zip([{ name: 'a.txt', content: story, method: 0 }]), limits).read('a.txt');
    expect(bytes.buffer.byteLength).toBe(story.length);
  });

  it.each<[string, Uint8Array, Zero1FileErrorCode]>([
    ['an empty file', new Uint8Array(0), 'empty'],
    ['a few letters', text('PK'), 'not-a-zero1-file'],
    ['a text', text(story), 'not-a-zero1-file'],
    ['an archive without files', zip([]), 'not-a-zero1-file'],
    ['more bytes than allowed', join(zip([{ name: 'a.txt', content: story }]), new Uint8Array(10_000_000)), 'too-big'],
    ['too many files', zip(Array.from({ length: 101 }, (_, i) => ({ name: `${i}`, content: 'x' }))), 'too-big'],
    ['one file that is too large', zip([{ name: 'a.txt', content: 'x', packed: new Uint8Array(100_000), size: 5_000_001 }]), 'too-big'],
    ['a document that is too large', zip([{ name: 'a.json', content: 'x', packed: new Uint8Array(100_000), size: 1_000_001 }]), 'too-big'],
    ['files that are too large together', zip([1, 2, 3].map((i) => ({ name: `${i}`, content: 'x', packed: new Uint8Array(100_000), size: 4_000_000 }))), 'too-big'],
    ['content that grows too much', zip([{ name: 'a.txt', content: '0'.repeat(100_000) }]), 'too-big'],
    ['the same name twice', zip([{ name: 'a.txt', content: 'x' }, { name: 'a.txt', content: 'y' }]), 'unsafe'],
    ['bytes behind the end', join(zip([{ name: 'a.txt', content: 'x' }]), raw('more')), 'damaged'],
    ['files the end does not count', zip([{ name: 'a.txt', content: 'x' }, { name: 'b.txt', content: 'y' }], { count: 1 }), 'damaged'],
    ['files that are not there', zip([{ name: 'a.txt', content: 'x' }], { count: 2 }), 'damaged'],
  ])('refuses %s before unpacking anything', (_, bytes, code) => {
    expect(() => openZip(bytes, limits)).toThrow(refused(code));
  });

  it.each<[string, Partial<ZipItem>, Zero1FileErrorCode]>([
    ['is larger than it claims', { size: 1700 }, 'damaged'],
    ['is smaller than it claims', { size: 1900 }, 'damaged'],
    ['has the wrong size and is not compressed', { size: 1700, method: 0 }, 'damaged'],
    ['has changed', { crc: 1 }, 'damaged'],
    ['is not really compressed', { packed: text('nonsense '.repeat(30)) }, 'damaged'],
    ['is locked with a password', { flags: 1 }, 'not-a-zero1-file'],
    ['is compressed in an unusual way', { method: 14 }, 'not-a-zero1-file'],
  ])('refuses a file that %s', (_, lie, code) => {
    expect(() => read(zip([{ name: 'a.txt', content: story, ...lie }]))).toThrow(refused(code));
  });
  it('copes with a name of any length', () => {
    const [name] = openZip(zip([{ name: 'n'.repeat(65_535), content: 'x' }]), limits).names;
    expect(name).toBe('n'.repeat(200));
  });
  it('refuses a file that is not there', () => {
    expect(() => read(zip([{ name: 'a.txt', content: 'x' }]), 'b.txt')).toThrow(refused('damaged'));
  });

  it('stops a bomb at once, whether it is honest about its size or not', () => {
    const packed = bomb();
    const open = (size: number) => openZip(zip([{ name: 'a.txt', content: '', packed, size }]), { ...limits, totalBytes: 50_000_000 });
    expect(() => open(4_000_000_000)).toThrow(refused('too-big'));
    expect(() => open(5_000_000).read('a.txt')).toThrow(refused('damaged'));
    expect(() => open(10).read('a.txt')).toThrow(refused('damaged'));
  });
  it('stops a bomb that uses the same content for many files', () => {
    const items: ZipItem[] = Array.from({ length: 90 }, (_, i) => ({ name: `${i}`, content: new Uint8Array(150_000), packed: deflateRawSync(new Uint8Array(150_000)), sameAs: i ? 0 : undefined }));
    expect(() => openZip(zip(items), { ...limits, ratio: 2000 })).toThrow(refused('too-big'));
  });

  it('calls a file damaged, whichever bit of its content has changed', () => {
    const content = `${story}The end.`;
    const bytes = zip([{ name: 'a.txt', content }]);
    const [start, length] = [30 + 'a.txt'.length, deflateRawSync(text(content)).length];
    let damaged = 0;
    for (let bit = 0; bit < length * 8; bit++) {
      const changed = bytes.slice();
      changed[start + (bit >> 3)] ^= 1 << (bit & 7);
      try {
        // A few bits make no difference: copying from one sentence further back gives the same words.
        expect(read(changed)).toBe(content);
      } catch (error) {
        expect(error).toEqual(refused('damaged'));
        damaged++;
      }
    }
    expect(damaged).toBeGreaterThan(length * 7);
  });

  it('refuses a file that was cut off anywhere', () => {
    const bytes = zip([{ name: 'a.txt', content: 'hello' }, { name: 'b.txt', content: story }]);
    for (let length = 4; length < bytes.length; length++) expect(() => openZip(bytes.subarray(0, length), limits)).toThrow(refused('damaged'));
  });
});

describe('makeZip', () => {
  const entries = [
    { name: 'first.json', bytes: text(story), compress: true },
    { name: 'photo', bytes: text(story), compress: false },
  ];
  it('writes what openZip reads, in the given order', () => {
    const archive = openZip(makeZip(entries), limits);
    expect(archive.names).toEqual(['first.json', 'photo']);
    expect(archive.read('first.json')).toEqual(text(story));
    expect(archive.read('photo')).toEqual(text(story));
  });
  it('gives the same bytes for the same content', () => {
    expect(makeZip(entries)).toEqual(makeZip(entries));
  });
});
