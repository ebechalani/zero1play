import { describe, expect, it } from 'vitest';
import {
  CORE_PACK_ID,
  EMPTY_CATALOG,
  packSigningPayload,
  releaseSigningPayload,
  zChannel,
  zMission,
  zPackManifest,
  zReleaseManifest,
} from '../schema/index.ts';
import { createSigningKey, sha256, verifyText } from '../util/hash.ts';
import { buildRelease, signRelease, type BuiltRelease, type PackDraft } from './builder.ts';
import { activity, core, NOW, pack, picture, resource } from './test-kit.ts';

const build = (packs: PackDraft[], previous: BuiltRelease | null = null) =>
  buildRelease({ packs, previous, title: { en: 'New animals' }, notes: {}, now: NOW });
const read = (built: BuiltRelease, hash: string) => JSON.parse(new TextDecoder().decode(built.files.find((file) => file.hash === hash)!.bytes));

describe('building a release', () => {
  it('starts with release 1 and version 1', async () => {
    const built = await build([await core(['cow', 'hen']), await pack('space', ['moon'])]);
    expect(built.release).toMatchObject({ release: 1, publishedAt: NOW, title: { en: 'New animals' } });
    expect(built.release.packs.map(({ id, version }) => [id, version])).toEqual([[CORE_PACK_ID, 1], ['space', 1]]);
    expect(built.channel).toMatchObject({ channel: 'stable', release: 1, signature: null });
  });

  it('writes files that lead from the channel to every pack', async () => {
    const built = await build([await core(['cow']), await pack('space', ['moon'])]);
    for (const file of built.files) expect(await sha256(file.bytes)).toBe(file.hash);
    expect(zChannel.parse(built.channel).manifest.bytes).toBe(built.files.at(-1)!.bytes.byteLength);
    expect(zReleaseManifest.parse(read(built, built.channel.manifest.hash))).toEqual(built.release);
    expect(built.release.packs.map(({ manifest }) => zPackManifest.parse(read(built, manifest.hash)))).toEqual(built.manifests);
    expect(built.files).toHaveLength(3);
  });

  it('finds every file, wherever it is used', async () => {
    const names = ['cow', 'cow-moves', 'cow-happy', 'cow-name', 'moo', 'cow-film', 'title', 'thumb', 'lesson', 'story', 'line', 'world', 'cover', 'snapshot'];
    const [image, animation, happy, name, moo, video, voice, thumbnail, lessonCover, story, line, world, cover, snapshot] = await Promise.all(names.map((text) => picture(text)));
    const cow = resource('cow', { image, animation, expressions: { happy }, audio: { ar: name }, sounds: [moo], video });
    const mission = zMission.parse({
      schema: 1, id: 'rescue', version: 1, title: {}, cover: story, startId: 'a', createdAt: NOW, updatedAt: NOW,
      scenes: [{ id: 'a', type: 'dialogue', lines: [{ speaker: 'zero', text: { en: 'Hi' }, voice: { fr: line } }], next: null }],
    });
    const draft = await pack('farm', [], {
      cover,
      resources: [cow],
      activities: [activity('game', ['cow'], { voice: { en: voice }, thumbnail, snapshots: [resource('old', { image: snapshot })] })],
      sequences: [{ schema: 1, id: 'day', version: 1, title: {}, description: {}, steps: [], ageRange: [3, 8], cover: lessonCover, color: 'red', origin: 'zero1', status: 'published', createdAt: NOW, updatedAt: NOW }],
      missions: [mission],
      catalog: { ...EMPTY_CATALOG, worlds: [{ id: 'w', name: {}, tagline: {}, order: 1, palette: { primary: 'red', secondary: 'red', accent: 'red' }, backgroundId: null, image: world, music: null, enabled: true, surprises: [] }] },
    });
    const { manifests, referencedFiles, release } = await build([draft]);
    const expected = await Promise.all(names.map(async (text) => (await picture(text)).hash));
    expect(manifests[0].files.map((file) => file.hash).sort()).toEqual(expected.sort());
    expect(referencedFiles.map((file) => file.hash).sort()).toEqual(expected.sort());
    expect(release.packs[0]).toMatchObject({ bytes: 1400, counts: { resources: 1, activities: 1, sequences: 1, missions: 1, printables: 0 } });
  });

  it('lets every pack stand on its own, and lists a shared file once', async () => {
    const built = await build([await core(['cow', 'hen']), await pack('farm', ['cow', 'pig'])]);
    const cow = (await picture('cow')).hash;
    expect(built.manifests.every(({ files }) => files.some(({ hash }) => hash === cow))).toBe(true);
    expect(built.referencedFiles).toHaveLength(3);
  });

  it('asks for the newest engine version that an activity was made for', async () => {
    const of = (id: string, version: string) => ({ engine: { id, version } });
    const activities = [activity('a', [], of('memory', '1.2.0')), activity('b', [], of('memory', '1.10.0')), activity('c', [], of('sorting', '0.3.1'))];
    const { manifests } = await build([await core([], { activities, requires: { app: '1.4.0' } })]);
    expect(manifests[0].requires).toEqual({ app: '1.4.0', engines: { memory: '1.10.0', sorting: '0.3.1' } });
  });

  it('refuses content that apps could not read, and says where the problem is', async () => {
    await expect(build([await pack('farm', [], { color: 'x'.repeat(40) })])).rejects.toThrow(/"farm".*color/);
    await expect(build([await pack('farm', []), await pack('farm', [])])).rejects.toThrow('Two packs have the id "farm"');
    await expect(build([await pack('farm', ['cow', 'cow/red'])])).rejects.toThrow('Two resources have the id "cow"');
    const cow = await picture('cow');
    const twice = [resource('a', { image: cow }), resource('b', { image: { ...cow, mime: 'image/png' } })];
    await expect(build([await pack('farm', [], { resources: twice })])).rejects.toThrow('two different ways');
  });
});

describe('versions', () => {
  it('stay the same for a pack that has not changed', async () => {
    const key = await createSigningKey();
    const sign = (built: BuiltRelease) => signRelease(built, key.privateKey, key.keyId);
    const farm = await pack('farm', ['cow']);
    const first = await sign(await build([await core(['cow']), farm]));
    const second = await sign(await build([await core(['cow', 'hen']), farm], first));
    expect(second.release.release).toBe(2);
    expect(second.release.packs[0].version).toBe(2);
    // The signature too. A new one would be different, because signing uses random numbers.
    expect(second.release.packs[1]).toEqual(first.release.packs[1]);
    expect(second.release.packs[0].signature).not.toEqual(first.release.packs[0].signature);
  });

  it('do not depend on the order in which a database returns rows or fields', async () => {
    const draft = await core(['cow', 'hen', 'pig'], { catalog: { ...EMPTY_CATALOG, skills: [{ id: 'b', name: {}, order: 0 }, { id: 'a', name: {}, order: 0 }] as never } });
    const shuffled = Object.fromEntries(Object.entries(draft).reverse()) as unknown as PackDraft;
    shuffled.resources = draft.resources.toReversed().map((item) => Object.fromEntries(Object.entries(item).reverse()) as typeof item);
    shuffled.catalog = { ...draft.catalog!, skills: draft.catalog!.skills.toReversed() };
    const first = await build([draft]);
    const second = await build([shuffled], first);
    expect(second.release.packs[0].version).toBe(1);
  });

  it('do not change because of private notes of the portal, which are left out', async () => {
    const draft = await core(['cow']);
    const first = await build([draft]);
    const resources = draft.resources.map((item) => ({ ...item, editedBy: 'maya@example.org' }));
    const second = await build([{ ...draft, resources }], first);
    expect(second.release.packs[0].version).toBe(1);
    expect(JSON.stringify(second.manifests)).not.toContain('example.org');
  });

  it('go up when old content is published again', async () => {
    const first = await build([await core(['cow'])]);
    const second = await build([await core(['cow/broken'])], first);
    const third = await build(first.manifests, second);
    expect(third.release).toMatchObject({ release: 3, packs: [{ version: 3 }] });
    expect(third.manifests[0]).toEqual({ ...first.manifests[0], version: 3 });
  });
});

describe('signing', () => {
  it('covers the channel and every pack', async () => {
    const { keyId, publicKey, privateKey } = await createSigningKey();
    const built = await signRelease(await build([await core(['cow']), await pack('farm', ['cow'])]), privateKey, keyId);
    const trusted = { [keyId]: publicKey };
    expect(await verifyText(releaseSigningPayload(built.channel), built.channel.signature, trusted)).toBe(true);
    for (const summary of built.release.packs) expect(await verifyText(packSigningPayload(summary), summary.signature, trusted)).toBe(true);
    // The signatures of the packs are part of the release, so the channel has to point at the signed one.
    expect(read(built, built.channel.manifest.hash)).toEqual(built.release);
    expect(built.files).toHaveLength(3);
  });

  it('is repeated for unchanged packs when the key was replaced', async () => {
    const [old, fresh] = [await createSigningKey(), await createSigningKey()];
    const farm = await pack('farm', ['cow']);
    const first = await signRelease(await build([farm]), old.privateKey, old.keyId);
    const second = await signRelease(await build([farm], first), fresh.privateKey, fresh.keyId);
    const [summary] = second.release.packs;
    expect(summary.version).toBe(1);
    expect(await verifyText(packSigningPayload(summary), summary.signature, { [fresh.keyId]: fresh.publicKey })).toBe(true);
  });
});
