import { beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { EngineLogic } from '../engine.ts';
import { LANGS } from '../lang.ts';
import type { FileRef } from '../schema/index.ts';
import { sha256 } from '../util/hash.ts';
import { createRng } from '../util/rng.ts';
import { ACTIVITY_FILE_LIMITS, importActivities, readActivityFile, writeActivityFile, type WriteActivityFileInput } from './activity-file.ts';
import { FILE_ERROR_MESSAGES, Zero1FileError, type Zero1FileErrorCode } from './errors.ts';
import { activity, createDevice, lesson, NOW, png, resource, story, svg, text, wav, zip, type ZipItem } from './fixtures.ts';
import { openZip } from './zip.ts';

const device = createDevice();
const write = (input: Partial<WriteActivityFileInput>) => writeActivityFile({ activities: [], readFile: device.readFile, appVersion: '1.2.3', now: NOW, ...input });
const refused = (code: Zero1FileErrorCode) => expect.objectContaining({ name: 'Zero1FileError', code });

let cowPicture: FileRef;
let cowSound: FileRef;
let henPicture: FileRef;
let voice: FileRef;
let cover: FileRef;
beforeAll(async () => {
  cowPicture = { ...(await device.add(svg('<circle r="1"/>'), 'image/svg+xml')), width: 10, height: 10, name: 'cow.svg' };
  henPicture = await device.add(png(64, 48), 'image/png');
  cowSound = await device.add(wav(1), 'audio/wav');
  voice = await device.add(wav(2), 'audio/wav');
  cover = await device.add(png(300, 200), 'image/png');
});

const cow = (more: object = {}) => resource('cow', { version: 3, name: { en: 'Cow', fr: 'Vache', ar: 'بَقَرَة' }, image: cowPicture, audio: { ar: cowSound }, ...more });
const hen = (more: object = {}) => resource('hen', { image: henPicture, ...more });
const farm = (more: object = {}) => activity('farm', { title: { en: 'Farm Animals', ar: 'حَيَواناتُ المَزْرَعَةِ' }, snapshots: [cow(), hen()], voice: { ar: voice }, thumbnail: cover, ...more });

describe('writeActivityFile and readActivityFile', () => {
  it('bring an activity to another device exactly as it was', async () => {
    const original = farm({ feedback: { correct: [{ ar: 'أَحْسَنْتَ!' }], retry: [] } });
    const { bytes, fileName, omitted } = await write({ activities: [original] });
    expect(fileName).toBe('Farm_Animals.zero1');
    expect(omitted).toEqual([]);

    const read = await readActivityFile(bytes);
    const measured = { ...original, snapshots: [cow(), hen({ image: { ...henPicture, width: 64, height: 48 } })], thumbnail: { ...cover, width: 300, height: 200 } };
    expect(read.activities).toEqual([{ ...measured, origin: 'imported' }]);
    expect(read).toMatchObject({ sequences: [], missing: [], warnings: [] });
    expect([...read.files.keys()].sort()).toEqual([cowPicture, cowSound, henPicture, voice, cover].map(({ hash }) => hash).sort());
    expect(read.files.get(cowPicture.hash)).toEqual({ bytes: svg('<circle r="1"/>'), mime: 'image/svg+xml' });
  });

  it('describe the content in a manifest', async () => {
    const other = activity('other', { engine: { id: 'memory', version: '1.10.0' }, languages: ['fr'], difficulty: 3, snapshots: [hen({ rights: { embeddable: false } })] });
    const { bytes } = await write({
      activities: [farm({ engine: { id: 'memory', version: '1.9.0' }, languages: ['ar'], snapshots: [cow()] }), other],
      packOf: ({ id }) => (id === 'hen' ? { id: 'zero1-core', version: 7 } : undefined),
    });
    const { manifest } = await readActivityFile(bytes);
    expect(manifest).toEqual({
      format: 'zero1.activity',
      formatVersion: 1,
      kind: 'activity',
      createdAt: NOW,
      appVersion: '1.2.3',
      title: { en: 'Farm Animals', ar: 'حَيَواناتُ المَزْرَعَةِ' },
      engines: { memory: '1.10.0' },
      languages: ['fr', 'ar'],
      difficulty: 3,
      resources: [
        { id: 'cow', version: 3, kind: 'animal', name: { en: 'Cow', fr: 'Vache', ar: 'بَقَرَة' }, embedded: true, pack: null },
        { id: 'hen', version: 1, kind: 'animal', name: { en: 'hen', ar: 'hen (ar)' }, embedded: false, pack: { id: 'zero1-core', version: 7 } },
      ],
      files: expect.arrayContaining([{ hash: cowPicture.hash, mime: 'image/svg+xml', bytes: cowPicture.bytes }]),
    });
    expect(manifest.files).toHaveLength(4);
  });

  it('bring a lesson with its activities in their order', async () => {
    const plan = lesson('monday', ['farm', 'song', 'farm'], { title: { ar: 'دَرْسُ الاِثْنَيْنِ' }, cover, color: '#ff0000' });
    const { bytes, fileName } = await write({ activities: [farm(), activity('song'), farm()], sequences: [plan], lang: 'ar' });
    expect(fileName).toBe('درس_الاثنين.zero1');
    const read = await readActivityFile(bytes);
    expect(read.manifest.kind).toBe('lesson');
    expect(read.activities.map(({ id }) => id)).toEqual(['farm', 'song']);
    expect(read.sequences).toEqual([{ ...plan, cover: { ...cover, width: 300, height: 200 }, origin: 'imported' }]);
    expect(read.files.has(cover.hash)).toBe(true);
  });

  it('bring a story with its games, its pictures and what somebody recorded for it', async () => {
    const barn = resource('barn', { kind: 'background', image: henPicture });
    const tale = story('lost-duck', ['farm', 'song', 'library-song', 'farm'], { title: { fr: 'Le canard perdu' }, cover, snapshots: [barn] });
    tale.scenes.unshift({ id: 'hello', type: 'dialogue', backgroundId: 'barn', propId: null, lines: [{ speaker: 'zero', text: { fr: 'Coucou !' }, expression: 'waving', voice: { fr: voice } }], next: 'game-0' });
    const { bytes, fileName, omitted } = await write({ activities: [farm({ languages: ['ar'], thumbnail: null, voice: {} }), activity('song', { difficulty: 2 })], missions: [tale] });
    expect([fileName, omitted]).toEqual(['Le_canard_perdu.zero1', []]);
    const read = await readActivityFile(bytes);
    expect(read.manifest).toMatchObject({ kind: 'story', title: tale.title, languages: ['en', 'fr', 'ar'], difficulty: 2 });
    expect(read.manifest.resources.map(({ id }) => id)).toEqual(['cow', 'hen', 'barn']);
    expect(read.activities.map(({ id }) => id)).toEqual(['farm', 'song']);
    expect(read.missions).toEqual([{ ...tale, cover: { ...cover, width: 300, height: 200 }, snapshots: [{ ...barn, image: { ...henPicture, width: 64, height: 48 } }], origin: 'imported' }]);
    for (const file of [cover, voice, henPicture]) expect(read.files.has(file.hash)).toBe(true);
    expect(read).toMatchObject({ sequences: [], missing: [], warnings: [] });
  });

  it('bring a story that has no games at all', async () => {
    const { bytes, fileName } = await write({ missions: [story('goodnight', [], { title: { ar: 'تُصْبِحُونَ عَلَى خَيْرٍ' } })] });
    expect(fileName).toBe('تصبحون_على_خير.zero1');
    const read = await readActivityFile(bytes);
    expect(read.activities).toEqual([]);
    expect(read.missions.map(({ id }) => id)).toEqual(['goodnight']);
    expect(read.manifest).toMatchObject({ kind: 'story', difficulty: 1, engines: {} });
  });

  it('bring a copy of everything that somebody made', async () => {
    const lessons = [lesson('monday', ['farm', 'song']), lesson('tuesday', ['library-song'])];
    const stories = [story('lost-duck', ['song'], { snapshots: [hen()] }), story('goodnight', [])];
    const { bytes, fileName } = await write({ activities: [farm(), activity('song'), activity('loose')], sequences: lessons, missions: stories, title: { en: 'My activities 2026-05-20' } });
    expect(fileName).toBe('My_activities_2026-05-20.zero1');
    const read = await readActivityFile(bytes);
    expect(read.manifest).toMatchObject({ kind: 'copy', title: { en: 'My activities 2026-05-20' } });
    expect([read.activities, read.sequences, read.missions].map((list) => list.map(({ id }) => id))).toEqual([['farm', 'song', 'loose'], ['monday', 'tuesday'], ['lost-duck', 'goodnight']]);
    expect(read.sequences.map(({ steps }) => steps)).toEqual(lessons.map(({ steps }) => steps));
    expect(read.missions.map(({ scenes }) => scenes)).toEqual(stories.map(({ scenes }) => scenes));
    expect(read).toMatchObject({ missing: [], warnings: [] });
  });

  it('still bring the lesson or the story of a file from the first trial versions', async () => {
    const plan = lesson('monday', ['farm']);
    const tale = story('lost-duck', ['farm']);
    const old = await tamper(edit('content.json', (content) => Object.assign(content, { sequences: undefined, missions: undefined, sequence: plan, mission: tale })));
    const read = await readActivityFile(old);
    expect([read.activities, read.sequences, read.missions].map((list) => list.map(({ id }) => id))).toEqual([['farm'], ['monday'], ['lost-duck']]);
    expect(read).not.toHaveProperty('sequence');
  });

  it('give the same file for the same content', async () => {
    expect((await write({ activities: [farm()] })).bytes).toEqual((await write({ activities: [farm()] })).bytes);
  });

  it.each([
    [{ en: 'Farm Animals' }, 'Farm_Animals.zero1'],
    [{ ar: 'حَيَواناتُ المَزْرَعَةِ' }, 'حيوانات_المزرعة.zero1'],
    [{ fr: 'À la ferme : l’été ?' }, 'À_la_ferme_l’été.zero1'],
    [{ en: '..\\../a/b "c" <d>|e' }, 'a_b_c_d_e.zero1'],
    [{ en: 'cow\u202egnp' }, 'cowgnp.zero1'],
    [{ en: 'CON' }, 'Zero1_CON.zero1'],
    [{ en: 'What a day...' }, 'What_a_day.zero1'],
    [{ en: `${'a'.repeat(79)}\u{1f404}` }, `${'a'.repeat(79)}.zero1`],
    [{ en: ' ' }, 'Zero1_Activity.zero1'],
    [{}, 'Zero1_Activity.zero1'],
  ])('name the file of %j', async (title, fileName) => {
    expect((await write({ activities: [activity('a', { title })] })).fileName).toBe(fileName);
  });

  describe('when a picture cannot travel', () => {
    it('leave its files out and say which one it is', async () => {
      const secret = hen({ rights: { embeddable: false } });
      const { bytes, omitted } = await write({ activities: [farm({ snapshots: [cow(), secret], thumbnail: henPicture })] });
      expect(omitted).toEqual([secret]);
      const read = await readActivityFile(bytes);
      expect(read.files.has(henPicture.hash)).toBe(false);
      expect(read.missing).toEqual([secret]);
      expect(read.manifest.resources.map(({ id, embedded }) => [id, embedded])).toEqual([['cow', true], ['hen', false]]);
      // The receiver may have the picture from the library.
      expect(read.activities[0]).toMatchObject({ snapshots: [{ id: 'cow' }, { id: 'hen', image: henPicture }], thumbnail: henPicture });
    });
    it('include a file that another picture may share', async () => {
      const { bytes, omitted } = await write({ activities: [farm({ snapshots: [hen(), resource('chick', { image: henPicture, rights: { embeddable: false } })] })] });
      expect(omitted).toEqual([]);
      expect((await readActivityFile(bytes)).files.has(henPicture.hash)).toBe(true);
    });
    it('cope with files that this device has lost', async () => {
      const lost = { hash: '1'.repeat(64), mime: 'image/png', bytes: 5 };
      const damaged = { ...henPicture, hash: '2'.repeat(64) };
      const readFile = async (file: FileRef) => (file.hash === damaged.hash ? { bytes: png() } : device.readFile(file));
      const activities = [farm({ snapshots: [cow({ image: lost }), hen({ image: damaged })], thumbnail: lost, voice: { fr: { ...lost, hash: '3'.repeat(64) }, ar: voice } })];
      const { bytes, omitted } = await write({ activities, readFile });
      expect(omitted.map(({ id }) => id)).toEqual(['cow', 'hen']);
      const read = await readActivityFile(bytes);
      expect(read.missing.map(({ id }) => id)).toEqual(['cow', 'hen']);
      // The sound of the cow is there, and the lost recording is not mentioned any more.
      expect([...read.files.keys()].sort()).toEqual([cowSound.hash, voice.hash].sort());
      expect(read.activities[0].voice).toEqual({ ar: voice });
    });
    it('do not count puppets, which have no files', async () => {
      const zero = resource('zero', { kind: 'character', rig: 'zero', rights: { embeddable: false } });
      const { bytes, omitted } = await write({ activities: [farm({ snapshots: [zero] })] });
      expect(omitted).toEqual([]);
      expect((await readActivityFile(bytes)).missing).toEqual([]);
    });
  });

  it('correct a wrong type of file, so the receiver can open it', async () => {
    const { bytes } = await write({ activities: [farm({ voice: { ar: { ...voice, mime: 'audio/webm' } } })] });
    const read = await readActivityFile(bytes);
    expect(read.activities[0].voice.ar).toEqual(voice);
    expect(read.files.get(voice.hash)?.mime).toBe('audio/wav');
  });
  it('do not write what nobody could open', async () => {
    await expect(write({ activities: [] })).rejects.toThrow(refused('empty'));
    await expect(write({ activities: [farm()], appVersion: '1.0.0 '.repeat(10) })).rejects.toThrow('appVersion');
    const film = new Uint8Array(ACTIVITY_FILE_LIMITS.entryBytes + 1);
    film.set(wav(3));
    await expect(write({ activities: [farm({ voice: { ar: await device.add(film, 'audio/wav') } })] })).rejects.toThrow(refused('too-big'));
  });
});

/** Takes a good file apart, lets somebody change it, and closes it again without any checks. */
async function tamper(change: (items: ZipItem[]) => ZipItem[] | void, input: Partial<WriteActivityFileInput> = {}): Promise<Uint8Array> {
  const { bytes } = await write({ activities: [farm()], sequences: [lesson('monday', ['farm'])], ...input });
  const archive = openZip(bytes, ACTIVITY_FILE_LIMITS);
  const items = archive.names.map((name): ZipItem => ({ name, content: archive.read(name) }));
  return zip(change(items) ?? items);
}
const item = (items: ZipItem[], name: string) => items.find((one) => one.name === name)!;
/** Changes a document as text, which can express more than JavaScript objects. */
const rewrite = (name: string, change: (json: string) => string) => (items: ZipItem[]) => {
  const document = item(items, name);
  document.content = change(new TextDecoder().decode(document.content as Uint8Array));
};
const edit = (name: string, change: (document: any) => void) =>
  rewrite(name, (json) => {
    const document = JSON.parse(json);
    change(document);
    return JSON.stringify(document);
  });
/** Exchanges the content of a file, and corrects the hashes everywhere, like a careful attacker. */
async function exchange(file: FileRef, bytes: Uint8Array, mime = file.mime, input: Partial<WriteActivityFileInput> = {}) {
  const hash = await sha256(bytes);
  return tamper((items) => {
    const entry = item(items, `files/${file.hash}`);
    entry.name = `files/${hash}`;
    entry.content = bytes;
    for (const name of ['manifest.json', 'content.json']) {
      const old = new RegExp(`"hash":"${file.hash}","mime":"${file.mime.replace('+', '\\+')}","bytes":\\d+`, 'g');
      rewrite(name, (json) => json.replace(old, `"hash":"${hash}","mime":"${mime}","bytes":${bytes.length}`))(items);
    }
  }, input);
}

describe('readActivityFile refuses', () => {
  const page = text('<html><script>alert(1)</script></html>');
  const evil = '../../Startup/evil.exe';
  it.each<[string, Zero1FileErrorCode, () => Promise<Uint8Array> | Uint8Array]>([
    ['a file with nothing in it', 'empty', () => new Uint8Array(0)],
    ['a photo', 'not-a-zero1-file', () => png()],
    ['an ordinary ZIP file', 'not-a-zero1-file', () => zip([{ name: 'holiday/beach.txt', content: 'sun' }, { name: 'content.json', content: '{}' }])],
    ['a ZIP file with the manifest of something else', 'not-a-zero1-file', () => zip([{ name: 'manifest.json', content: '{"name":"My website"}' }])],
    ['a content pack', 'not-a-zero1-file', () => zip([{ name: 'manifest.json', content: '{"format":"zero1.pack","formatVersion":1}' }])],
    ['a manifest that is no object', 'not-a-zero1-file', () => zip([{ name: 'manifest.json', content: 'null' }])],
    ['a manifest that is not JSON', 'damaged', () => zip([{ name: 'manifest.json', content: '{"format":' }])],
    ['a future version of the format', 'newer-format', () => zip([{ name: 'manifest.json', content: '{"format":"zero1.activity","formatVersion":2}' }, { name: 'new-idea', content: '?' }])],
    ['a kind of file from the future', 'newer-format', () => zip([{ name: 'manifest.json', content: '{"format":"zero1.world","formatVersion":1}' }])],
    ['a version that is no number', 'damaged', () => zip([{ name: 'manifest.json', content: '{"format":"zero1.activity","formatVersion":{"valueOf":1,"toString":1}}' }])],
    ['a manifest without details', 'damaged', () => tamper(edit('manifest.json', (manifest) => delete manifest.files))],
    ['a file without activities', 'empty', () => tamper(edit('content.json', (content) => (content.activities = content.sequences = [])))],
    ['an activity that is not valid', 'damaged', () => tamper(edit('content.json', (content) => (content.activities[0].rules.rounds = 9999)))],
    ['an activity that is code', 'damaged', () => tamper(edit('content.json', (content) => (content.activities[0].config = 'alert(1)')))],
    ['two activities with the same id', 'damaged', () => tamper(edit('content.json', (content) => content.activities.push(content.activities[0])))],
    ['two lessons with the same id', 'damaged', () => tamper(edit('content.json', (content) => content.sequences.push(content.sequences[0])))],
    ['a missing document', 'damaged', () => tamper((items) => items.filter(({ name }) => name !== 'content.json'))],
    ['a missing picture', 'damaged', () => tamper((items) => items.filter(({ name }) => name !== `files/${cowPicture.hash}`))],
    ['a picture that is listed twice', 'damaged', () => tamper(edit('manifest.json', (manifest) => manifest.files.push(manifest.files[0])))],
    ['a file nobody expects', 'unsafe', () => tamper((items) => [...items, { name: 'readme.txt', content: 'hello' }])],
    ['a name that leads out of the folder', 'unsafe', () => tamper((items) => [...items, { name: evil, content: 'MZ' }])],
    ['a name that starts at the top', 'unsafe', () => tamper((items) => [...items, { name: '/etc/passwd', content: 'root' }])],
    ['a name with a drive', 'unsafe', () => tamper((items) => [...items, { name: 'C:\\Windows\\evil.dll', content: 'MZ' }])],
    ['a folder', 'unsafe', () => tamper((items) => [...items, { name: 'files/', content: '' }])],
    ['a bad name instead of a hash', 'damaged', () => tamper((items) => edit('manifest.json', (manifest) => (manifest.files[0].hash = evil))(items))],
    ['the same name twice', 'unsafe', () => tamper((items) => [...items, items[1]])],
    ['a picture with other content than its hash', 'damaged', () => tamper((items) => void (item(items, `files/${cowPicture.hash}`).content = svg('<g/>')))],
    ['a picture of another size than it says', 'damaged', () => tamper(edit('manifest.json', (manifest) => manifest.files[0].bytes++))],
    ['a web page that calls itself a photo', 'unsafe', () => exchange(henPicture, page)],
    ['a web page that calls itself an SVG', 'unsafe', () => exchange(cowPicture, page)],
    ['a drawing that calls itself a photo', 'unsafe', () => exchange(henPicture, svg())],
    ['an animation with code', 'unsafe', () => exchange(cowPicture, text('{"fr":1,"ip":0,"op":1,"w":1,"h":1,"layers":[{"ks":{"o":{"k":1,"x":"alert(1)"}}}]}'), 'application/json')],
    ['a file type we do not know', 'damaged', () => exchange(henPicture, page, 'text/html' as never)],
    ['keys that change every object', 'unsafe', () => tamper(rewrite('content.json', (json) => json.replace('"config":{', '"config":{"__proto__":{"admin":true},')))],
    ['keys that change every object, spelled differently', 'unsafe', () => tamper(rewrite('manifest.json', (json) => json.replace('"title":{', '"title":{"__pr\\u006fto__":{"admin":true},')))],
    ['keys that reach the maker of objects', 'unsafe', () => tamper(rewrite('content.json', (json) => json.replace('"config":{', '"config":{"constructor":{"prototype":{"admin":true}},')))],
    ['documents that are nested a thousand times', 'unsafe', () => tamper(rewrite('content.json', (json) => json.replace('"config":{', `"config":{"a":${'['.repeat(1000)}${']'.repeat(1000)},`)))],
    ['text in no known encoding', 'damaged', () => tamper((items) => void (item(items, 'content.json').content = Uint8Array.of(0x7b, 0xff, 0x7d)))],
  ])('%s', async (_, code, make) => {
    await expect(readActivityFile(await make())).rejects.toThrow(refused(code));
    expect(({} as { admin?: boolean }).admin).toBeUndefined();
  });

  it('more than the limits allow', async () => {
    const { bytes } = await write({ activities: [farm()] });
    const everything = { totalBytes: bytes.length - 1, entries: 3, entryBytes: 10, jsonBytes: 100, ratio: 1 };
    for (const [name, value] of Object.entries(everything)) {
      await expect(readActivityFile(bytes, { limits: { [name]: value } }), name).rejects.toThrow(refused('too-big'));
    }
  });
  it('a file that was cut off anywhere', async () => {
    const { bytes } = await write({ activities: [farm()] });
    for (let length = 4; length < bytes.length; length += 13) await expect(readActivityFile(bytes.subarray(0, length))).rejects.toThrow(refused('damaged'));
  });
  it('damaged files with an explanation, and never fails in another way', async () => {
    const { bytes } = await write({ activities: [farm()], sequences: [lesson('monday', ['farm'])] });
    const rng = createRng(7);
    for (let round = 0; round < 300; round++) {
      const damaged = bytes.slice();
      for (let i = rng.int(1, 4); i > 0; i--) damaged[rng.int(0, damaged.length - 1)] = rng.int(0, 255);
      const error = await readActivityFile(damaged).then(() => null, (reason: unknown) => reason);
      if (error) expect(error).toBeInstanceOf(Zero1FileError);
    }
  });
  it('with a friendly message in every language', () => {
    for (const [code, message] of Object.entries(FILE_ERROR_MESSAGES)) {
      expect(new Zero1FileError(code as Zero1FileErrorCode, 'detail').friendly).toBe(message);
      for (const lang of LANGS) expect(message[lang].length).toBeGreaterThan(20);
    }
  });
});

describe('readActivityFile makes safe', () => {
  it('a picture with a script, under a new name', async () => {
    const read = await readActivityFile(await exchange(cowPicture, svg('<script>alert(1)</script><circle r="1" onclick="alert(2)"/>')));
    const { hash, bytes } = cowPicture;
    expect(read.activities[0].snapshots[0].image).toMatchObject({ hash, bytes, name: 'cow.svg' });
    expect(read.files.get(hash)?.bytes).toEqual(svg('<circle r="1"/>'));
    expect(read.missing).toEqual([]);
    expect(read.warnings).toEqual([{ code: 'picture-cleaned', subject: cow().name, message: expect.objectContaining({ fr: expect.any(String) }) }]);
    expect(await Promise.all([...read.files].map(async ([name, file]) => name === (await sha256(file.bytes))))).toEqual([true, true, true, true, true]);
  });
  it('a harmless picture without a word', async () => {
    const read = await readActivityFile(await exchange(cowPicture, svg('<!-- made by hand --><circle r="1"/>')));
    expect(read.activities[0].snapshots[0].image?.hash).toBe(cowPicture.hash);
    expect(read.warnings).toEqual([]);
  });
  it.each<[string, () => FileRef, Uint8Array]>([
    ['a picture that cannot be cleaned', () => cowPicture, text('<svg xmlns="http://www.w3.org/2000/svg"><g></svg>')],
    ['a photo with too many pixels', () => henPicture, png(60_000, 60_000)],
  ])('by leaving out %s', async (_, file, bytes) => {
    const { hash, mime } = file();
    const read = await readActivityFile(await exchange(file(), bytes, mime, { activities: [farm({ thumbnail: { hash, mime, bytes: 1 } })] }));
    const [{ snapshots, thumbnail }] = read.activities;
    const affected = snapshots.find(({ image }) => !image)!;
    expect(read.missing).toEqual([affected]);
    expect(thumbnail).toBeNull();
    expect(read.files.size).toBe(3);
    expect(read.warnings.map(({ code, subject }) => [code, subject])).toEqual([['picture-removed', affected.name], ['picture-removed', farm().title]]);
  });
  it('colours that would load something', async () => {
    const color = 'url(//evil.example/a.png)';
    const backdrop = { ground: 0.8, dark: true, sky: color };
    const meadow = resource('meadow', { kind: 'background', backdrop });
    const { bytes } = await write({ activities: [farm({ snapshots: [meadow] })], sequences: [lesson('monday', ['farm'], { color })] });
    const read = await readActivityFile(bytes);
    expect(read.sequences[0].color).toBe('#2563EB');
    expect(read.activities[0].snapshots[0].backdrop).toEqual({ ...backdrop, sky: '#E0F2FE' });
    const told = await readActivityFile((await write({ missions: [story('trap', [], { snapshots: [meadow] })] })).bytes);
    expect(told.missions[0].snapshots[0].backdrop).toEqual({ ...backdrop, sky: '#E0F2FE' });
  });
  it('the cover of a story', async () => {
    const tale = story('tale', [], { cover: cowPicture });
    const cleaned = await readActivityFile(await exchange(cowPicture, svg('<script>alert(1)</script>'), undefined, { activities: [], sequences: [], missions: [tale] }));
    expect(cleaned.warnings).toEqual([expect.objectContaining({ code: 'picture-cleaned', subject: tale.title })]);
    const removed = await readActivityFile(await exchange(cowPicture, text('<svg xmlns="http://www.w3.org/2000/svg"><g></svg>'), undefined, { activities: [], sequences: [], missions: [tale] }));
    expect(removed.missions[0].cover).toBeNull();
    expect(removed.warnings).toEqual([expect.objectContaining({ code: 'picture-removed', subject: tale.title })]);
  });
  it('by returning only files that the activities use', async () => {
    const read = await readActivityFile(await tamper(edit('content.json', (content) => (content.activities[0].thumbnail = null))));
    expect(read.files.has(cover.hash)).toBe(false);
    expect(read.files.size).toBe(4);
  });
  it('and forgets fields it does not know', async () => {
    const read = await readActivityFile(await tamper(edit('content.json', (content) => (content.activities[0].onStart = 'alert(1)'))));
    expect(read.activities[0]).not.toHaveProperty('onStart');
  });
});

it('readActivityFile tells which activities this app cannot play', async () => {
  const engines = { memory: { id: 'memory', version: '1.0.0', schema: z.object({ items: z.array(z.string()) }) } as unknown as EngineLogic };
  const { bytes } = await write({
    activities: [farm(), activity('new', { engine: { id: 'painting', version: '1.0.0' } }), activity('bad', { config: { items: 5 } })],
  });
  const { activities, warnings } = await readActivityFile(bytes, { engines });
  expect(activities).toHaveLength(3);
  expect(warnings).toEqual(
    ['new', 'bad'].map((id) => ({ code: 'activity-unreadable', subject: { en: `Game ${id}` }, message: expect.objectContaining({ ar: expect.any(String) }) })),
  );
});

describe('importActivities', () => {
  const games = [activity('a'), activity('b', { basedOn: { id: 'a', version: 1 } })];
  const content = { activities: games, sequences: [lesson('monday', ['a', 'b', 'library-song', 'a'])], missions: [] };
  it('keeps ids that are free', () => {
    expect(importActivities(content, ['c', 'tuesday'])).toEqual(content);
  });
  it('gives new ids to everything that would overwrite something, and every mention follows', () => {
    const { activities, sequences: [sequence] } = importActivities(content, new Set(['a', 'monday', 'library-song']));
    const [first, second] = activities;
    expect(first.id).toMatch(/^act_\w+$/);
    expect(second).toMatchObject({ id: 'b', basedOn: { id: first.id, version: 1 } });
    expect(sequence.id).toMatch(/^lesson_\w+$/);
    expect(sequence.steps).toEqual([first.id, 'b', 'library-song', first.id].map((activityId) => ({ activityId })));
  });
  it('makes a second copy when a file is imported twice', async () => {
    const { bytes } = await write({ activities: [farm()], sequences: [lesson('monday', ['farm'])] });
    const stored = new Map<string, unknown>();
    for (let time = 0; time < 3; time++) {
      const { activities, sequences } = importActivities(await readActivityFile(bytes), stored.keys());
      for (const document of [...activities, ...sequences]) stored.set(document.id, document);
      expect(sequences[0].steps).toEqual([{ activityId: activities[0].id }]);
    }
    expect(stored.size).toBe(6);
  });
  it('does the same for a story', () => {
    const tale = { activities: games, sequences: [], missions: [story('tale', ['a', 'b', 'library-song', 'a'])] };
    expect(importActivities(tale, ['c', 'another'])).toEqual(tale);
    const { activities, missions: [mission] } = importActivities(tale, ['a', 'tale', 'library-song']);
    expect(mission.id).toMatch(/^story_\w+$/);
    expect(mission.scenes.flatMap((scene) => (scene.type === 'activity' ? [scene.activityId] : []))).toEqual([activities[0].id, 'b', 'library-song', activities[0].id]);
    // The ways between its scenes are its own business.
    expect(mission.scenes.map(({ id }) => id)).toEqual(tale.missions[0].scenes.map(({ id }) => id));
  });
  it('gives new ids to several lessons and stories at once', () => {
    const copy = { activities: games, sequences: [...content.sequences, lesson('tuesday', ['a'])], missions: [story('tale', ['a']), story('dream', ['b'])] };
    const { activities, sequences, missions } = importActivities(copy, ['a', 'monday', 'dream']);
    expect(new Set([...sequences, ...missions].map(({ id }) => id)).size).toBe(4);
    expect([sequences[1].id, missions[0].id]).toEqual(['tuesday', 'tale']);
    expect(sequences[1].steps).toEqual([{ activityId: activities[0].id }]);
    expect(missions[0].scenes.flatMap((scene) => (scene.type === 'activity' ? [scene.activityId] : []))).toEqual([activities[0].id]);
  });
});
