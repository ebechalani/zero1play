import { beforeAll, describe, expect, it } from 'vitest';
import { buildRelease, signRelease } from '../content/builder.ts';
import { stableBytes } from '../content/stable-json.ts';
import type { PackFile } from '../content/types.ts';
import { packSigningPayload, zPackManifest, type FileRef, type PackSummary } from '../schema/index.ts';
import { createSigningKey, sha256, signText, type Bytes, type TrustedKeys } from '../util/hash.ts';
import type { Zero1FileErrorCode } from './errors.ts';
import { activity, createDevice, NOW, png, resource, svg, text, wav, zip, type ZipItem } from './fixtures.ts';
import { PACK_FILE_LIMITS, readPackFile, writePackFile } from './pack-file.ts';
import { openZip } from './zip.ts';

const device = createDevice();
const refused = (code: Zero1FileErrorCode) => expect.objectContaining({ name: 'Zero1FileError', code });

let key: Awaited<ReturnType<typeof createSigningKey>>;
let trustedKeys: TrustedKeys;
let cowPicture: FileRef;
let cover: FileRef;
let published: { summary: PackSummary; manifestBytes: Bytes };

/** Publishes a pack the way the server does. */
async function publish(more: object = {}): Promise<typeof published> {
  const draft = zPackManifest.parse({
    schema: 1, id: 'space', version: 1, type: 'themed', name: { en: 'Space Adventures', fr: 'Aventures dans l’espace', ar: 'مُغامَراتُ الفَضاء' }, description: { en: 'Rockets' },
    cover, requires: {}, resources: [resource('cow', { image: cowPicture })], activities: [activity('moon', { origin: 'zero1' })], files: [], ...more,
  });
  const built = await buildRelease({ packs: [draft], previous: null, title: {}, notes: {}, now: NOW });
  const { release, files } = await signRelease(built, key.privateKey, key.keyId);
  const [summary] = release.packs;
  return { summary, manifestBytes: files.find(({ hash }) => hash === summary.manifest.hash)!.bytes };
}

beforeAll(async () => {
  key = await createSigningKey();
  trustedKeys = { [key.keyId]: key.publicKey };
  cowPicture = await device.add(svg(), 'image/svg+xml');
  cover = await device.add(png(), 'image/png');
  published = await publish();
});

const write = (pack = published) => writePackFile({ ...pack, readFile: device.readFile });

describe('writePackFile and readPackFile', () => {
  it('bring a pack to another device, byte by byte', async () => {
    const { bytes, fileName } = await write();
    expect(fileName).toBe('Space_Adventures_v1.zero1pack');
    const pack: PackFile = await readPackFile(bytes, { trustedKeys });
    expect(pack.trusted).toBe(true);
    expect(pack.summary).toEqual(published.summary);
    expect(pack.manifestBytes).toEqual(published.manifestBytes);
    expect(pack.manifest.activities[0].origin).toBe('zero1');
    expect([...pack.files.keys()].sort()).toEqual([cowPicture.hash, cover.hash].sort());
    expect(pack.files.get(cowPicture.hash)).toEqual({ bytes: svg(), mime: 'image/svg+xml' });
  });
  it('name the file in another language', async () => {
    expect((await writePackFile({ ...published, readFile: device.readFile, lang: 'ar' })).fileName).toBe('مغامرات_الفضاء_v1.zero1pack');
  });
  it('do not write a pack that is not complete', async () => {
    const readFile = async () => undefined;
    await expect(writePackFile({ ...published, readFile })).rejects.toThrow('missing or damaged');
    await expect(writePackFile({ ...published, readFile: async () => ({ bytes: text('other') }) })).rejects.toThrow('missing or damaged');
    await expect(writePackFile({ ...published, manifestBytes: text('{}'), readFile })).rejects.toThrow('not the manifest of version 1');
  });
});

/** Takes a pack apart, lets somebody change it, and closes it again without any checks. */
async function tamper(change: (items: ZipItem[], about: { summary: PackSummary }) => ZipItem[] | void, pack = published): Promise<Uint8Array> {
  const archive = openZip((await write(pack)).bytes, PACK_FILE_LIMITS);
  const items = archive.names.map((name): ZipItem => ({ name, content: archive.read(name) }));
  const about = JSON.parse(new TextDecoder().decode(archive.read('manifest.json')));
  const changed = change(items, about) ?? items;
  changed[0] = { name: 'manifest.json', content: JSON.stringify(about) };
  return zip(changed);
}
/** Replaces the whole content, and signs it when asked to. */
async function forge(content: object, signed: boolean): Promise<Uint8Array> {
  const bytes = stableBytes(content);
  const summary = { ...published.summary, manifest: { hash: await sha256(bytes), bytes: bytes.length } };
  if (signed) summary.signature = { keyId: key.keyId, value: await signText(packSigningPayload(summary), key.privateKey) };
  return tamper((items, about) => {
    about.summary = summary;
    items[1].content = bytes;
  });
}
const contentOf = (pack: typeof published) => JSON.parse(new TextDecoder().decode(pack.manifestBytes));

describe('readPackFile does not trust', () => {
  it('a pack that is signed with another key, or not at all', async () => {
    const { bytes } = await write();
    const other = await createSigningKey();
    expect((await readPackFile(bytes, { trustedKeys: {} })).trusted).toBe(false);
    expect((await readPackFile(bytes, { trustedKeys: { [key.keyId]: other.publicKey } })).trusted).toBe(false);
    const unsigned = await write({ ...published, summary: { ...published.summary, signature: null } });
    expect((await readPackFile(unsigned.bytes, { trustedKeys })).trusted).toBe(false);
    const strange = await write({ ...published, summary: { ...published.summary, signature: { keyId: 'constructor', value: 'x' } } });
    expect((await readPackFile(strange.bytes, { trustedKeys })).trusted).toBe(false);
  });
  it('content that somebody has changed', async () => {
    const pack = await readPackFile(await forge({ ...contentOf(published), name: { en: 'Free sweets' } }, false), { trustedKeys });
    expect(pack.summary.name).toEqual({ en: 'Free sweets' });
    expect(pack.trusted).toBe(false);
  });
  it('what the outside of the file says about its content', async () => {
    const bytes = await tamper((_, { summary }) => {
      Object.assign(summary, { name: { en: 'Free sweets' }, type: 'core', counts: { ...summary.counts, activities: 500 } });
      summary.requires.app = '99.0.0';
    });
    expect(await readPackFile(bytes, { trustedKeys })).toMatchObject({ trusted: true, summary: published.summary });
  });
});

describe('readPackFile refuses', () => {
  const packWith = async (bytes: Bytes, mime: FileRef['mime']) => write(await publish({ cover: await device.add(bytes, mime) })).then((file) => file.bytes);
  const page = text('<html><script>alert(1)</script></html>');
  it.each<[string, Zero1FileErrorCode, () => Promise<Uint8Array> | Uint8Array]>([
    ['a file with nothing in it', 'empty', () => new Uint8Array(0)],
    ['an ordinary ZIP file', 'not-a-zero1-file', () => zip([{ name: 'a.txt', content: 'x' }])],
    ['an activity', 'not-a-zero1-file', () => zip([{ name: 'manifest.json', content: '{"format":"zero1.activity","formatVersion":1}' }])],
    ['a future version of the format', 'newer-format', () => zip([{ name: 'manifest.json', content: '{"format":"zero1.pack","formatVersion":2}' }])],
    ['a manifest without a summary', 'damaged', () => zip([{ name: 'manifest.json', content: '{"format":"zero1.pack","formatVersion":1}' }])],
    ['content that does not fit to its hash', 'damaged', () => tamper((items) => void (items[1].content = '{}'))],
    ['content from the future, when it is genuine', 'newer-format', () => forge({ ...contentOf(published), schema: 2 }, true)],
    ['content that makes no sense, when it is not', 'damaged', () => forge({ ...contentOf(published), schema: 2 }, false)],
    ['content of another pack', 'unsafe', () => forge({ ...contentOf(published), id: 'zero1-core' }, false)],
    ['content of another version', 'unsafe', () => forge({ ...contentOf(published), version: 9 }, true)],
    ['keys that change every object', 'unsafe', () => forge(JSON.parse(JSON.stringify(contentOf(published)).replace('"name":', '"constructor":{},"name":')), false)],
    ['a missing file', 'damaged', () => tamper((items) => items.slice(0, -1))],
    ['a file nobody expects', 'unsafe', () => tamper((items) => [...items, { name: '../evil.exe', content: 'MZ' }])],
    ['a file with other content', 'damaged', () => tamper((items) => void (items.find(({ name }) => name.endsWith(cover.hash))!.content = png(5, 5)))],
    ['a web page that calls itself a photo', 'unsafe', () => packWith(page, 'image/png')],
    ['a sound that calls itself a film', 'unsafe', () => packWith(wav(1), 'video/mp4')],
    ['a picture with a script', 'unsafe', () => packWith(svg('<script>alert(1)</script>'), 'image/svg+xml')],
    ['a file that was cut off', 'damaged', async () => (await write()).bytes.subarray(0, 500)],
  ])('%s', async (_, code, make) => {
    await expect(readPackFile(await make(), { trustedKeys })).rejects.toThrow(refused(code));
  });
  it('more than the limits allow', async () => {
    const { bytes } = await write();
    await expect(readPackFile(bytes, { trustedKeys, limits: { jsonBytes: 100 } })).rejects.toThrow(refused('too-big'));
  });
});

it('readPackFile accepts harmless leftovers in pictures, because it cannot change them', async () => {
  const picture = await device.add(text('<!-- made by hand --><svg xmlns="http://www.w3.org/2000/svg" data-name="cow"/>\n'), 'image/svg+xml');
  const { bytes } = await write(await publish({ cover: picture }));
  expect((await readPackFile(bytes, { trustedKeys })).files.has(picture.hash)).toBe(true);
});
