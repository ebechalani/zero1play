// Collects the licences of everything that other people made and that is part of an app.
// Most of them ask for exactly this: that their text travels with every copy.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';

export const LICENCES_FILE = 'licences.txt';

export interface Licence {
  name: string;
  version: string;
  licence: string;
  text: string;
}

/** The package that a file belongs to. Folders inside a package may have a package.json without a name. */
export function packageOf(file: string): Licence | undefined {
  for (let folder = dirname(file); dirname(folder) !== folder; folder = dirname(folder)) {
    const path = join(folder, 'package.json');
    if (!existsSync(path)) continue;
    const { name, version, license } = JSON.parse(readFileSync(path, 'utf8')) as { name?: string; version?: string; license?: string };
    if (!name || !version) continue;
    const file = readdirSync(folder).find((entry) => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(entry));
    return { name, version, licence: license ?? '', text: file ? readFileSync(join(folder, file), 'utf8').trim() : '' };
  }
}

const LINE = '-'.repeat(72);
export const licencesText = (licences: Iterable<Licence>) =>
  [...licences]
    .toSorted((a, b) => a.name.localeCompare(b.name))
    .map(({ name, version, licence, text }) => `${name} ${version}${licence && ` (${licence})`}\n\n${text || 'The package contains no text of its licence.'}\n`)
    .join(`\n${LINE}\n\n`);

/** Style sheets do not say where their fonts come from, so those packages are named by hand. */
export function licences(fonts: string[]): Plugin {
  const fromFonts = () => new Map(fonts.map((name) => [name, packageOf(join(import.meta.dirname, '../../node_modules', name, 'index.css'))!]));
  return {
    name: 'zero1-licences',
    configureServer(server) {
      server.middlewares.use(`/${LICENCES_FILE}`, (_request, response) => {
        response.setHeader('content-type', 'text/plain; charset=utf-8');
        response.end(licencesText(fromFonts().values()));
      });
    },
    generateBundle(_options, bundle) {
      const found = fromFonts();
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue;
        for (const id of chunk.moduleIds) {
          if (id.startsWith('\0') || !id.includes('node_modules')) continue;
          const entry = packageOf(id);
          if (entry) found.set(entry.name, entry);
        }
      }
      this.emitFile({ type: 'asset', fileName: LICENCES_FILE, source: licencesText(found.values()) });
    },
  };
}
