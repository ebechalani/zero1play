import { join } from 'node:path';
import { expect, it } from 'vitest';
import { licencesText, packageOf } from './licences.ts';

const modules = join(import.meta.dirname, '../../node_modules');

it('finds the package and the licence of a file deep inside it', () => {
  const react = packageOf(join(modules, 'react/cjs/react.production.js'))!;
  expect(react).toMatchObject({ name: 'react', licence: 'MIT' });
  expect(react.text).toMatch(/Permission is hereby granted/);
  expect(packageOf(join(modules, '@fontsource/opendyslexic/files/x.woff2'))).toMatchObject({ name: '@fontsource/opendyslexic', text: expect.stringMatching(/SIL OPEN FONT LICENSE/i) });
});

it('writes them in order, and says when a package has no text', () => {
  const text = licencesText([{ name: 'b', version: '2.0.0', licence: 'MIT', text: 'Copyright B' }, { name: 'a', version: '1.0.0', licence: '', text: '' }]);
  expect(text.indexOf('a 1.0.0')).toBeLessThan(text.indexOf('b 2.0.0 (MIT)'));
  expect(text).toContain('Copyright B');
  expect(text).toContain('contains no text');
});
