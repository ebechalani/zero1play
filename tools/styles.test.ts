// Three things that Safari measures in its own way. Nobody notices them in another browser, so the style sheets are read here.
import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** Every rule of every style sheet: whom it is for, and what it sets. */
const RULES = globSync(['packages/*/src/**/*.css', 'apps/*/src/**/*.css'], { cwd: ROOT }).flatMap((sheet) =>
  Array.from(readFileSync(`${ROOT}${sheet}`, 'utf8').replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g), ([, selector, body]) => ({
    sheet,
    selector: selector.trim().replace(/\s+/g, ' '),
    body,
  })),
);
const wrong = (test: (body: string, selector: string) => boolean) => RULES.filter(({ body, selector }) => test(body, selector)).map(({ sheet, selector }) => `${sheet}: ${selector}`);
const sets = (body: string, property: string, value = '.') => new RegExp(`(?<![\\w-])${property}: *(?! )(${value})`).test(body);

/** Rings and dots with nothing in them, and covers, whose size never comes from what is in them. */
const EMPTY = ['.sm-meter-way > i', '.scales-call', '.mp-ring', '.nl-spot', '.ptr-aim', '.ptr-invite > i', '.z1-cover-ask::before', '.sea-gone', '.magic-show > .z1-cover', '.create-magic-show .z1-cover'];

/**
 * A box with a ratio grows by its border and its inner margin as soon as something in it is 100% high, and what is in it
 * gets too high. In a grid, both keep their size. A box whose width does not count the margin needs `min-height: 0` as well.
 */
const grows = (body: string) =>
  sets(body, 'aspect-ratio') &&
  (sets(body, 'padding', '[^ 0]|0\\.|0 [^0]') || sets(body, 'border', '[^ 0n]|0\\.')) &&
  !sets(body, 'height') &&
  !(sets(body, 'display', '(inline-)?grid') && (!sets(body, 'box-sizing', 'content-box') || sets(body, 'min-height', '0(;|$)')));

it('makes a grid of every box that has a ratio and a border or an inner margin', () => {
  expect(RULES.length).toBeGreaterThan(5000);
  expect(wrong((body, selector) => grows(body) && !EMPTY.includes(selector))).toEqual([]);

  expect(grows('width: 4rem; aspect-ratio: 1; padding: 5%;')).toBe(true);
  expect(grows('display: flex; min-height: 0; aspect-ratio: 1; padding: 5%;')).toBe(true);
  expect(grows('box-sizing: content-box; display: grid; aspect-ratio: 1; padding: 5%;')).toBe(true);
  for (const more of ['height: 4rem;', 'display: grid;', 'display: inline-grid;', 'box-sizing: content-box; display: grid; min-height: 0;']) expect(grows(`width: 4rem; aspect-ratio: 1; padding: 5%; ${more}`)).toBe(false);
  expect(grows('aspect-ratio: 1; border: 2px solid red;')).toBe(true);
  expect(grows('aspect-ratio: 1; padding: 0; border: 0;')).toBe(false);
  expect(grows('aspect-ratio: 1; border-radius: 50%;')).toBe(false);
});

/** In a column, such a box gets its height from the whole width of the column: the margins beside it are forgotten. */
const forgets = (body: string) => sets(body, 'aspect-ratio') && sets(body, 'margin-inline(-start|-end)?', '(?!auto|0(;|$| 0| auto)).') && !sets(body, 'width') && !sets(body, 'height');

it('gives a width to every box that has a ratio and margins beside it', () => {
  expect(wrong(forgets)).toEqual([]);

  expect(forgets('aspect-ratio: 16 / 9; margin-inline: 1rem;')).toBe(true);
  expect(forgets('aspect-ratio: 16 / 9; margin-inline: 1rem; width: calc(100% - 2rem);')).toBe(false);
  expect(forgets('aspect-ratio: 16 / 9; margin-inline: auto;')).toBe(false);
  expect(forgets('aspect-ratio: 16 / 9; margin-inline: 0;')).toBe(false);
});

/** A field is never stretched to its edges. One that lies invisibly over its label would be as small as a tick box. */
const shrinks = (body: string, selector: string) =>
  selector.split(',').some((one) => /(^|[ >])(input|select|textarea)(\[[^\]]*\]|:[\w-]+)*$/.test(one)) && sets(body, 'inset') && !(sets(body, 'width', '(?!auto).') && sets(body, 'height', '(?!auto).'));

it('gives a width and a height to every field that lies over its label', () => {
  expect(wrong(shrinks)).toEqual([]);

  expect(shrinks('position: absolute; inset: 0;', '.ages input')).toBe(true);
  expect(shrinks('inset: -4px; width: auto; height: auto;', '.ages > input[type=radio]:checked')).toBe(true);
  expect(shrinks('position: absolute; inset: 0; width: 100%; height: 100%;', '.ages input')).toBe(false);
  expect(shrinks('position: absolute; inset: 0;', '.ages span')).toBe(false);
});
