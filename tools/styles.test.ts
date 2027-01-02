// Three things that Safari measures in its own way. Nobody notices them in another browser, so the style sheets are read here.
import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** What the style sheets say about each selector, everywhere together. Conditions such as the size of the window are left out. */
const SAID = new Map<string, { sheets: Set<string>; body: string }>();
for (const sheet of globSync(['packages/*/src/**/*.css', 'apps/*/src/**/*.css'], { cwd: ROOT })) {
  const text = readFileSync(`${ROOT}${sheet}`, 'utf8').replace(/\/\*[^]*?\*\//g, '');
  for (const [, selectors, body] of text.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
    for (const one of selectors.split(/,(?![^(]*\))/)) {
      const selector = one.trim().replace(/\s+/g, ' ');
      const said = SAID.get(selector) ?? { sheets: new Set(), body: '' };
      SAID.set(selector, { sheets: said.sheets.add(sheet), body: `${said.body};${body}` });
    }
  }
}
const wrong = (test: (body: string, selector: string) => boolean) =>
  [...SAID].filter(([selector, { body }]) => test(body, selector)).map(([selector, { sheets }]) => `${[...sheets].join(', ')}: ${selector}`);

/** All values that a property gets. `auto` is no value. */
const values = (body: string, property: string) =>
  Array.from(body.matchAll(new RegExp(`(?<![\\w-])(?:${property}): *(?<value>[^;]+)`, 'g')), ({ groups }) => groups!.value.replace('!important', '').trim()).filter((value) => value !== 'auto');
const sets = (body: string, property: string, value = /./) => values(body, property).some((one) => value.test(one));

/** A length that is not nothing. */
const LENGTH = /(?<![\w#.-])(\d*\.)?\d*[1-9]\d*(\.\d+)?(%|[a-z]{1,5})(?![\w(])|(calc|min|max|clamp)\(|var\((?!--color)/;
const hasRatio = (body: string) => sets(body, 'aspect-ratio', /^(?!auto)/);
const hasWidth = (body: string) => sets(body, 'width|inline-size');
const hasHeight = (body: string) => sets(body, 'height|block-size');

/** Rings, dots and icons with nothing in them, covers, whose size never comes from what is in them, and a box that `.item-look` makes a grid. */
const FINE = ['.sm-meter-way > i', '.scales-call', '.mp-ring', '.nl-spot', '.ptr-aim', '.ptr-invite > i', '.z1-cover-ask::before', '.sea-gone', '.le-mark', '.home-faces svg', '.magic-show > .z1-cover', '.create-magic-show .z1-cover', '.change-tile .item-look'];

/**
 * A box with a ratio grows by its border and its inner margin as soon as something in it is 100% high, and what is in it
 * gets too high. In a grid, both keep their size. A box whose width does not count the margin needs `min-height: 0` as well.
 */
const grows = (body: string) =>
  hasRatio(body) &&
  sets(body, '(padding|border)(-(block|inline|top|right|bottom|left|start|end|width))*', LENGTH) &&
  !hasHeight(body) &&
  !(sets(body, 'display', /grid/) && (!sets(body, 'box-sizing', /content-box/) || sets(body, 'min-height', /^0$/)));

it('makes a grid of every box that has a ratio and a border or an inner margin', () => {
  expect(SAID.size).toBeGreaterThan(5000);
  expect(wrong((body, selector) => grows(body) && !FINE.includes(selector))).toEqual([]);

  expect(grows('width: 4rem; aspect-ratio: 1; padding: 5%;')).toBe(true);
  expect(grows('display: flex; min-height: 0; aspect-ratio: 1; padding: 5%;')).toBe(true);
  expect(grows('box-sizing: content-box; display: grid; aspect-ratio: 1; padding: 5%;')).toBe(true);
  for (const edge of ['padding: 0 0.5rem', 'padding: 0 0 1rem', 'padding-inline: 1rem', 'padding-top: var(--edge)', 'border: 2px solid red', 'border-block: 0.5px solid', 'border-width: 1px']) expect(grows(`height: auto; aspect-ratio: 1; ${edge};`)).toBe(true);
  for (const more of ['height: 4rem;', 'block-size: 4rem;', 'display: grid;', 'display: inline-grid;', 'box-sizing: content-box; display: grid; min-height: 0;']) expect(grows(`width: 4rem; aspect-ratio: 1; padding: 5%; ${more}`)).toBe(false);
  for (const nothing of ['padding: 0', 'padding: 0 !important', 'border: 0', 'border: none', 'border: 0 solid rgb(30 42 90)', 'border-radius: 50%', 'border-color: #123456']) expect(grows(`aspect-ratio: 1; ${nothing};`)).toBe(false);
  expect(grows('aspect-ratio: auto; padding: 1rem;')).toBe(false);
});

/** What a margin leaves free beside a box, whichever way it is written. */
const beside = (body: string) => [
  ...values(body, 'margin-(inline(-start|-end)?|left|right)').flatMap((value) => value.split(/ (?![^(]*\))/)),
  ...values(body, 'margin').flatMap((value) => value.split(/ (?![^(]*\))/).filter((_, at, all) => at % 2 === 1 || all.length === 1)),
];
/** In a column, such a box gets its height from the whole width of the column: the margins beside it are forgotten. */
const forgets = (body: string) => hasRatio(body) && beside(body).some((margin) => LENGTH.test(margin)) && !hasWidth(body) && !hasHeight(body);

it('gives a width to every box that has a ratio and margins beside it', () => {
  expect(wrong(forgets)).toEqual([]);

  for (const margin of ['margin-inline: 1rem', 'margin: 0 1rem', 'margin: 1rem', 'margin-left: 1rem', 'margin-inline: auto 1rem', 'margin: 0 0 0 calc(1rem + 2px)']) {
    expect(forgets(`aspect-ratio: 16 / 9; width: auto; ${margin};`)).toBe(true);
    expect(forgets(`aspect-ratio: 16 / 9; width: calc(100% - 2rem); ${margin};`)).toBe(false);
  }
  for (const nothing of ['margin-inline: auto', 'margin-inline: 0', 'margin: 1rem auto', 'margin: 1rem 0 2rem', 'margin-top: 1rem']) expect(forgets(`aspect-ratio: 16 / 9; ${nothing};`)).toBe(false);
});

/** A radio button or a tick box that keeps its own look is never stretched. One that lies invisibly over its label would stay tiny. */
const staysSmall = (body: string, selector: string) =>
  /(^|[ >+~])(input|:is\([^)]*input[^)]*\))[^ >+~]*$/.test(selector) &&
  !sets(body, 'appearance', /none/) &&
  (/(?<![\w-])(width|height): *auto/.test(body) || (sets(body, 'position', /absolute/) && !(hasWidth(body) && hasHeight(body))));

it('stretches every field that lies over its label', () => {
  expect(wrong(staysSmall)).toEqual([]);

  const over = 'position: absolute; inset: 0; opacity: 0;';
  for (const selector of ['.ages input', '.ages > input[type=radio]:checked', '.ages input:not(.small)', '.ages :is(input, select)']) expect(staysSmall(`${over} width: auto; height: auto;`, selector)).toBe(true);
  expect(staysSmall('inset: -4px; width: auto;', '.ages input')).toBe(true);
  expect(staysSmall(`${over} appearance: none;`, '.ages input')).toBe(false);
  expect(staysSmall(`${over} width: 100%; height: 100%;`, '.ages input')).toBe(false);
  expect(staysSmall(over, '.ages span')).toBe(false);
  expect(staysSmall(over, '.ages input + span')).toBe(false);
});
