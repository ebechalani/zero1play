import { describe, expect, it } from 'vitest';
import { stableBytes } from '../content/stable-json.ts';
import { summarizePack } from '../content/builder.ts';
import { zPackManifest } from '../schema/index.ts';
import { sha256 } from '../util/hash.ts';
import { writeActivityFile } from './activity-file.ts';
import { activity, png, zip } from './fixtures.ts';
import { ZERO1_FILE_TYPES } from './format.ts';
import { writePackFile } from './pack-file.ts';
import { readZero1File } from './read-file.ts';

const readFile = async () => undefined;

describe('readZero1File', () => {
  it('recognises an activity', async () => {
    const { bytes } = await writeActivityFile({ activities: [activity('farm')], readFile, appVersion: '1.0.0' });
    expect(await readZero1File(bytes, { trustedKeys: {} })).toMatchObject({ format: 'zero1.activity', activities: [{ id: 'farm', origin: 'imported' }] });
  });
  it('recognises a content pack', async () => {
    const manifest = zPackManifest.parse({ schema: 1, id: 'space', version: 1, type: 'themed', name: { en: 'Space' }, description: {}, requires: {}, resources: [], activities: [], files: [] });
    const manifestBytes = stableBytes(manifest);
    const summary = summarizePack(manifest, { hash: await sha256(manifestBytes), bytes: manifestBytes.length }, null);
    const { bytes } = await writePackFile({ summary, manifestBytes, readFile });
    expect(await readZero1File(bytes, { trustedKeys: {} })).toMatchObject({ format: 'zero1.pack', summary: { id: 'space' }, trusted: false });
  });
  it.each([
    ['nothing', new Uint8Array(0), 'empty'],
    ['a photo', png(), 'not-a-zero1-file'],
    ['an ordinary ZIP file', zip([{ name: 'a.txt', content: 'x' }]), 'not-a-zero1-file'],
    ['something newer', zip([{ name: 'manifest.json', content: '{"format":"zero1.world"}' }]), 'newer-format'],
  ])('refuses %s', async (_, bytes, code) => {
    await expect(readZero1File(bytes, { trustedKeys: {} })).rejects.toMatchObject({ name: 'Zero1FileError', code });
  });
  it('limits an activity more than a pack', async () => {
    const big = zip([{ name: 'manifest.json', content: '{"format":"zero1.activity","formatVersion":1}' }, { name: 'content.json', content: 'x', packed: new Uint8Array(200_000), size: 30_000_000 }]);
    await expect(readZero1File(big, { trustedKeys: {} })).rejects.toMatchObject({ code: 'too-big' });
  });
});

it('the file types are the ones that the installed apps register', () => {
  expect(ZERO1_FILE_TYPES).toEqual({
    'zero1.activity': { extension: 'zero1', mime: 'application/vnd.zero1.activity+zip' },
    'zero1.pack': { extension: 'zero1pack', mime: 'application/vnd.zero1.pack+zip' },
  });
});
