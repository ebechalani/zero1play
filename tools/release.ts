// Prepares the page on GitHub where people download the installers: gives the files names that
// say who needs them, and writes the text above them. .github/workflows/apps.yml uses it.
//   node tools/release.ts <folder with the installers> <new folder> <file for the text>
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';

interface Download {
  /** How the file ends that a build makes. */
  built: string;
  /** Never changes, so a link to the newest release always leads to the newest installer. */
  name: string;
  /** Who needs it. Missing for files that only the app itself asks for, when it looks for a newer version. */
  who?: string;
}

const DOWNLOADS: Download[] = [
  { built: '-setup.exe', name: 'Zero1-Play-Windows.exe', who: 'Windows 10 or 11' },
  { built: '.dmg', name: 'Zero1-Play-Mac.dmg', who: 'Mac with macOS 14 or newer' },
  { built: '-debug.apk', name: 'Zero1-Play-Android-trial.apk', who: 'Tablet or phone with Android 8 or newer (trial version)' },
  { built: '.deb', name: 'Zero1-Play-Linux.deb', who: 'Linux: Ubuntu, Debian, Mint' },
  { built: '.AppImage', name: 'Zero1-Play-Linux.AppImage', who: 'Any other Linux' },
  { built: '.msi', name: 'Zero1-Play-Windows-for-schools.msi', who: 'Many Windows computers of a school at once' },
  { built: '.app.tar.gz', name: 'Zero1-Play-Mac.app.tar.gz' },
];

/** The name of a built file on the download page. */
export function downloadName(path: string): string {
  const signature = path.endsWith('.sig') ? '.sig' : '';
  const file = basename(path, signature);
  const download = DOWNLOADS.find(({ built }) => file.endsWith(built));
  if (!download) throw new Error(`Nobody has said what "${file}" should be called. Add it to DOWNLOADS in tools/release.ts.`);
  return download.name + signature;
}

/** What docs/NEWS.md says about a version, or nothing when it does not say anything. */
export function newsOf(version: string, news: string): string {
  const [, ...parts] = news.split(/^## /m);
  const part = parts.find((text) => text.startsWith(`${version}\n`));
  return part?.slice(version.length).trim() ?? '';
}

/** The text above the files. `guide` is the address of the guide for teachers and parents, and `news` says what is new. */
export function releaseNotes(names: string[], guide: string, news = ''): string {
  const rows = DOWNLOADS.filter(({ name, who }) => who && names.includes(name)).map(({ name, who }) => `| ${who} | **${name}** |`);
  return `Zero1 Play is a world of learning games for children aged 3 to 12, in English, French and Arabic.
Every game is inside the app. It needs no internet, no account and has no advertisements.

| Your device | Your file |
| --- | --- |
${rows.join('\n')}

The files are below, under **Assets**. Your device will ask whether you trust the file, because it does
not come from an app store. **[The guide](${guide})** shows what to press then, and the first steps in the app.
${news && `\n## What is new\n\n${news}\n`}`;
}

if (import.meta.main) {
  const [from, to, text] = process.argv.slice(2);
  const { GITHUB_REPOSITORY = '', GITHUB_REF_NAME = '' } = process.env;
  const files = (await readdir(from, { recursive: true, withFileTypes: true })).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name));
  await mkdir(to, { recursive: true });
  const names = new Map<string, string>();
  for (const file of files) {
    const name = downloadName(file);
    if (names.has(name)) throw new Error(`Two files would be called "${name}": ${names.get(name)} and ${file}`);
    names.set(name, file);
    await copyFile(file, join(to, name));
  }
  const read = (file: string) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');
  const { version } = JSON.parse(await read('apps/play/package.json')) as { version: string };
  const guide = `https://github.com/${GITHUB_REPOSITORY}/blob/${GITHUB_REF_NAME}/docs/USER_GUIDE.md`;
  await writeFile(text, releaseNotes([...names.keys()], guide, newsOf(version, await read('docs/NEWS.md'))));
  console.log([...names.keys()].join('\n'));
}
