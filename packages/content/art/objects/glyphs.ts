// Letters and numbers as chunky toys. The shapes are outlines of Fredoka and Baloo
// Bhaijaan 2, both under the SIL Open Font License, turned into paths so no font is
// needed. The interface uses Cairo, but this face is clearer for learning letters:
// real bowls, a closed loop for the letter ha, and round dots.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import opentype, { type Font } from 'opentype.js';
import { decompress } from 'wawoff2';
import { mix, RAMPS, type RampName } from '../../../art/src/kit.ts';
import { object, type Drawing } from '../define.ts';

const require = createRequire(import.meta.url);
const load = async (file: string) => {
  // Copied, because the decoder reuses its memory for the next font.
  const bytes = Uint8Array.from(await decompress(readFileSync(require.resolve(file))));
  return opentype.parse(bytes.buffer);
};
const latin = await load('@fontsource/fredoka/files/fredoka-latin-700-normal.woff2');
const arabic = await load('@fontsource/baloo-bhaijaan-2/files/baloo-bhaijaan-2-arabic-700-normal.woff2');

const COLORS: RampName[] = ['coral', 'orange', 'yellow', 'leaf', 'turquoise', 'blue', 'purple', 'pink'];

/** One glyph or number, scaled to fill the canvas and centred by its visible shape. */
function toy(id: string, text: string, font: Font, color: RampName, soften = 0): Drawing {
  return object(id, (a) => {
    const probe = font.getPath(text, 0, 0, 100).getBoundingBox();
    const size = 100 * Math.min((432 - soften) / (probe.x2 - probe.x1), (432 - soften) / (probe.y2 - probe.y1), 5.6);
    const scale = size / 100;
    const x = 256 - ((probe.x1 + probe.x2) / 2) * scale;
    const y = 256 - ((probe.y1 + probe.y2) / 2) * scale;
    const d = font.getPath(text, x, y, size).toPathData(1);
    const ramp = RAMPS[color];
    // Outlining with round joins softens sharp corners. Font outlines overlap
    // themselves, so light and shade are made by shifting the whole shape.
    const shape = (fill: string, dx = 0, dy = 0) =>
      `<path d="${d}" fill="${fill}" stroke="${fill}" stroke-width="${soften}" stroke-linejoin="round"${dx || dy ? ` transform="translate(${dx} ${dy})"` : ''}/>`;
    a.raw(shape(ramp.shade, 7, 13)).raw(shape(ramp.deep, 4, 7));
    const mask = a.def((key) => `<mask id="${key}" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">${shape('#fff')}</mask>`);
    a.raw(`<g mask="url(#${mask})">${shape(mix(ramp.light, '#FFFFFF', 0.55))}${shape(a.volume(color), 5, 6)}</g>`);
  });
}

const LATIN = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
const ARABIC: [string, string][] = [
  ['alif', 'ا'], ['ba', 'ب'], ['ta', 'ت'], ['tha', 'ث'], ['jim', 'ج'], ['hah', 'ح'], ['kha', 'خ'],
  ['dal', 'د'], ['dhal', 'ذ'], ['ra', 'ر'], ['zay', 'ز'], ['sin', 'س'], ['shin', 'ش'], ['sad', 'ص'],
  ['dad', 'ض'], ['tah', 'ط'], ['zah', 'ظ'], ['ayn', 'ع'], ['ghayn', 'غ'], ['fa', 'ف'], ['qaf', 'ق'],
  ['kaf', 'ك'], ['lam', 'ل'], ['mim', 'م'], ['nun', 'ن'], ['ha', 'ه'], ['waw', 'و'], ['ya', 'ي'],
];

export default [
  ...Array.from({ length: 21 }, (_, n) => toy(`number-${n}`, String(n), latin, COLORS[n % COLORS.length])),
  ...LATIN.map((letter, i) => toy(`letter-en-${letter.toLowerCase()}`, letter, latin, COLORS[i % COLORS.length])),
  ...ARABIC.map(([name, letter], i) => toy(`letter-ar-${name}`, letter, arabic, COLORS[(i * 3) % COLORS.length], 6)),
];
