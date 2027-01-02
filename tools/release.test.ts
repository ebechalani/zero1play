// The page where people download the installers. The names on the left are those of a real build.
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { NEWEST } from '../packages/content/src/activities/newest.ts';
import { downloadName, newsOf, releaseNotes } from './release.ts';

const BUILT = {
  'zero1-play-windows/nsis/Zero1 Play_0.1.0_x64-setup.exe': 'Zero1-Play-Windows.exe',
  'zero1-play-windows/nsis/Zero1 Play_0.1.0_x64-setup.exe.sig': 'Zero1-Play-Windows.exe.sig',
  'zero1-play-windows/msi/Zero1 Play_0.1.0_x64_en-US.msi': 'Zero1-Play-Windows-for-schools.msi',
  'zero1-play-macos/dmg/Zero1 Play_0.1.0_universal.dmg': 'Zero1-Play-Mac.dmg',
  'zero1-play-macos/macos/Zero1 Play.app.tar.gz': 'Zero1-Play-Mac.app.tar.gz',
  'zero1-play-linux/deb/Zero1 Play_0.1.0_amd64.deb': 'Zero1-Play-Linux.deb',
  'zero1-play-linux/appimage/Zero1 Play_0.1.0_amd64.AppImage': 'Zero1-Play-Linux.AppImage',
  'zero1-play-android-trial/app-debug.apk': 'Zero1-Play-Android-trial.apk',
};

it('gives every installer a name that says who needs it, and never loses one', () => {
  for (const [built, name] of Object.entries(BUILT)) expect(downloadName(built)).toBe(name);
  expect(() => downloadName('Zero1 Play_0.1.0_x64.rpm')).toThrow(/Nobody has said/);
});

it('says which file is for whom, but not which files only the app asks for', () => {
  const text = releaseNotes(Object.values(BUILT), 'https://example.org/guide');
  expect(text.match(/^\| .* \| \*\*Zero1-Play-.*\*\* \|$/gm)).toHaveLength(6);
  expect(text).not.toMatch(/\.sig|\.tar\.gz/);
  expect(releaseNotes(['Zero1-Play-Mac.dmg'], '')).not.toContain('Windows');
});

it('says what is new in this version, and nothing about others', async () => {
  const read = (file: string) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');
  const { version } = JSON.parse(await read('apps/play/package.json')) as { version: string };
  const news = newsOf(version, await read('docs/NEWS.md'));
  expect(news, `docs/NEWS.md says nothing about ${version}`).toMatch(/^- /);
  expect(news).not.toContain('## ');
  expect(releaseNotes(Object.values(BUILT), '', news)).toContain(`## What is new\n\n${news}`);
  expect(newsOf('9.9.9', await read('docs/NEWS.md'))).toBe('');
  expect(releaseNotes(Object.values(BUILT), '')).not.toContain('What is new');
});

it('calls games new in the version that brought them and in the one after it, and not for ever', async () => {
  const { version } = JSON.parse(await readFile(new URL('../apps/play/package.json', import.meta.url), 'utf8')) as { version: string };
  // 0.8.0 is step 8. 0.8.1 brings corrections and is the same step.
  const step = (of: string) => Number(of.split('.')[0]) * 1000 + Number(of.split('.')[1]);
  const tooOld = Object.keys(NEWEST).filter((of) => step(version) - step(of) > 1);
  expect(tooOld, 'These games are not new any more. Take them out of packages/content/src/activities/newest.ts').toEqual([]);
  expect(Object.keys(NEWEST).filter((of) => step(of) > step(version))).toEqual([]);
});

it('uses the names that the guide links to', async () => {
  const guide = await readFile(new URL('../docs/USER_GUIDE.md', import.meta.url), 'utf8');
  const linked = [...guide.matchAll(/releases\/latest\/download\/([\w.-]+)/g)].map(([, name]) => name);
  expect(new Set(linked)).toEqual(new Set(Object.values(BUILT).filter((name) => !/\.sig$|\.tar\.gz$/.test(name))));
});
