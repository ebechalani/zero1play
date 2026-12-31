// @vitest-environment happy-dom
import { bytesOf, core, createTestServer, pack, picture, starterOf } from '@zero1/core/content/test-kit.ts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadStarter, starterFileName } from './starter.ts';

const BASE = 'https://app.test/starter/';
const [cow, fish] = [await picture('cow'), await picture('fish')];
const server = await createTestServer();
const { release, summary, manifest, packs: [sea, zoo] = [] } = starterOf(
  await server.publish([await core(['cow']), await pack('sea', ['fish', 'cow']), await pack('zoo', ['lion'])]),
  'sea',
  'zoo',
);
const json = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));

/** The folder that ships with the app, and a web server that answers with its start page when something is not there. */
function folder(changes: Record<string, Uint8Array<ArrayBuffer> | null> = {}, missing = () => new Response('<!doctype html>')) {
  const files: Record<string, Uint8Array<ArrayBuffer> | null> = {
    'index.json': json({ release, summary }),
    [`files/${summary.manifest.hash}.json`]: json(manifest),
    [`files/${cow.hash}.webp`]: bytesOf(cow),
    ...changes,
  };
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (address: string) => {
    asked.push(address);
    const file = files[address.replace(BASE, '')];
    return file ? new Response(file) : missing();
  });
  return asked;
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the collection inside the app', () => {
  it('is described by two small files, and pictures are read when somebody needs their bytes', async () => {
    const asked = folder();
    const starter = (await loadStarter(BASE))!;
    expect([starter.release, starter.summary, starter.manifest]).toEqual([release, summary, manifest]);
    expect(asked).toEqual([`${BASE}index.json`, `${BASE}files/${summary.manifest.hash}.json`]);
    expect(starterFileName(cow)).toBe(`${cow.hash}.webp`);
    expect([starter.files.has(cow.hash), starter.files.has('f'.repeat(64))]).toEqual([true, false]);
    expect(starter.files.url(cow.hash)).toBe(`${BASE}files/${cow.hash}.webp`);
    expect(asked).toHaveLength(2);
    expect(await starter.files.read(cow.hash)).toEqual({ bytes: bytesOf(cow), mime: 'image/webp' });
    expect(await starter.files.read('f'.repeat(64))).toBeUndefined();
    expect(asked).toHaveLength(3);
  });

  it('can bring packs along, and goes without one that cannot be read', async () => {
    const complaint = vi.spyOn(console, 'error').mockImplementation(() => {});
    const packs = { 'index.json': json({ release, summary, packs: [sea.summary, zoo.summary] }), [`files/${sea.summary.manifest.hash}.json`]: json(sea.manifest), [`files/${fish.hash}.webp`]: bytesOf(fish) };
    const asked = folder(packs);
    const starter = (await loadStarter(BASE))!;
    expect([starter.manifest, starter.packs]).toEqual([manifest, [sea]]);
    expect(asked).toHaveLength(4);
    expect(complaint).toHaveBeenCalledOnce();
    expect([starter.files.has(cow.hash), starter.files.has(fish.hash)]).toEqual([true, true]);
    expect((await starter.files.read(fish.hash))!.bytes).toEqual(bytesOf(fish));
  });

  it('is found next to the page when its address is relative', async () => {
    const asked = folder();
    await loadStarter('./starter/');
    expect(asked[0]).toBe(new URL('starter/index.json', document.baseURI).href);
  });

  it('may be missing, because a website can do without it', async () => {
    const complaint = vi.spyOn(console, 'error').mockImplementation(() => {});
    folder({ 'index.json': null }, () => new Response('Not found', { status: 404 }));
    expect(await loadStarter(BASE)).toBeNull();
    expect(complaint).not.toHaveBeenCalled();
  });

  it.each([
    ['the start page of the website', { 'index.json': null }],
    ['a list that cannot be read', { 'index.json': json({ release: {}, summary }) }],
    ['a description that is gone', { [`files/${summary.manifest.hash}.json`]: null }],
  ])('does not count when it is only %s', async (_, changes) => {
    const complaint = vi.spyOn(console, 'error').mockImplementation(() => {});
    folder(changes);
    expect(await loadStarter(BASE)).toBeNull();
    expect(complaint).toHaveBeenCalledOnce();
  });

  it('gives no picture instead of a wrong one', async () => {
    folder({ [`files/${cow.hash}.webp`]: null });
    const starter = (await loadStarter(BASE))!;
    expect(await starter.files.read(cow.hash)).toBeUndefined();
    vi.stubGlobal('fetch', async () => Promise.reject(new TypeError('Failed to fetch')));
    expect(await starter.files.read(cow.hash)).toBeUndefined();
  });
});
