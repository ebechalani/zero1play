// A basket that is woven from Ones and Zeros, in four layers: its things stand between the back
// and the wall, and its mouth can open. Drawings instead of elements: see packages/art/src/bitmap.ts.
import { mix, RAMPS, rampOf, type Ramp } from '@zero1/art';
import { BASKET_COLORS } from './logic.ts';
import { basketShape, HEIGHT, type BasketShape } from './shape.ts';

const n = (value: number) => String(Math.round(value * 10) / 10);
const WHITE = '#FFFFFF';

/** The family of a colour. Snow gets a deeper shade than usual, or a white basket would vanish in front of a cloud. */
export function rampFor(color: string, index: number): Ramp {
  const base = (/^#[0-9a-f]{6}$/i.test(color) ? color : BASKET_COLORS[index % BASKET_COLORS.length]).toUpperCase();
  if (base === RAMPS.snow.base) return { ...RAMPS.snow, deep: RAMPS.metal.base, shade: RAMPS.metal.deep };
  return Object.values(RAMPS).find((ramp) => ramp.base === base) ?? rampOf(base);
}

/** From back to front. Things stand between the mouth and the wall. */
interface BasketLayers {
  /** The shadow on the ground, and the ears. */
  under: string;
  /** The inside, and the rim behind the things. */
  mouth: string;
  /** Woven, in front of them. */
  wall: string;
  /** The front of the rim. */
  rim: string;
}

const drawn = new Map<string, BasketLayers>();

export function basketLayers(aspect: number, ramp: Ramp): BasketLayers {
  const key = `${aspect} ${ramp.base}`;
  let layers = drawn.get(key);
  if (!layers) {
    const shape = basketShape(aspect);
    const page = (content: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(shape.width)} ${HEIGHT}" width="${n(shape.width * 4)}" height="${HEIGHT * 4}">${content}</svg>`;
    layers = { under: page(under(shape, ramp)), mouth: page(mouth(shape, ramp)), wall: page(wall(shape, ramp)), rim: page(rim(shape, ramp, 'front')) };
    drawn.set(key, layers);
  }
  return layers;
}

const stops = (...list: [at: number, color: string, opacity?: number][]) =>
  list.map(([at, color, opacity = 1]) => `<stop offset="${at}" stop-color="${color}"${opacity < 1 ? ` stop-opacity="${opacity}"` : ''}/>`).join('');

function under({ rim: thick, x, y, rx, ground, base }: BasketShape, { base: color, deep, shade }: Ramp): string {
  const ear = (side: -1 | 1) => {
    const d = `M${n(x + side * rx * 0.95)} ${n(y - thick * 0.2)}C${n(x + side * (rx + thick * 1.15))} ${n(y - thick * 0.6)} ${n(x + side * (rx + thick * 1.25))} ${n(y + thick * 2.6)} ${n(x + side * rx * 0.97)} ${n(y + thick * 2.4)}`;
    return `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="${deep}" stroke-width="${n(thick * 0.72)}"/><path d="${d}" stroke="${color}" stroke-width="${n(thick * 0.52)}" transform="translate(${n(-thick * 0.06)} ${n(-thick * 0.08)})"/></g>`;
  };
  return `<defs><radialGradient id="s">${stops([0, shade, 0.5], [0.6, shade, 0.28], [1, shade, 0])}</radialGradient></defs>
  <ellipse cx="${n(x)}" cy="${n(ground)}" rx="${n(base * 1.12)}" ry="${n(thick * 1.1)}" fill="url(#s)"/>
  ${ear(-1)}${ear(1)}`;
}

function mouth(shape: BasketShape, ramp: Ramp): string {
  const { x, y, rx, ry } = shape;
  const { light, base, deep, shade } = ramp;
  return `<defs><linearGradient id="l" x1=".2" y1="0" x2=".45" y2="1">${stops([0, mix(shade, deep, 0.7)], [0.55, mix(light, base, 0.72)], [1, mix(WHITE, light, 0.8)])}</linearGradient></defs>
  <ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="url(#l)"/>
  ${rim(shape, ramp, 'back')}`;
}

/** Half of a thick ring: a soft tube with the light on its upper left. */
function rim({ rim: thick, x, y, rx, ry }: BasketShape, { light, base, deep }: Ramp, half: 'front' | 'back'): string {
  const arc = `M${n(x - rx)} ${n(y)}A${n(rx)} ${n(ry)} 0 0 ${half === 'back' ? 1 : 0} ${n(x + rx)} ${n(y)}`;
  return `<defs><linearGradient id="r" gradientUnits="userSpaceOnUse" x1="${n(x - rx)}" y1="${n(y - ry)}" x2="${n(x + rx)}" y2="${n(y + ry)}">${stops([0, mix(WHITE, light, 0.7)], [0.45, light, 0.55], [1, light, 0.1])}</linearGradient></defs>
  <g fill="none" stroke-linecap="round">
    <path d="${arc}" stroke="${deep}" stroke-width="${n(thick)}"/>
    <path d="${arc}" stroke="${base}" stroke-width="${n(thick * 0.8)}" transform="translate(${n(-thick * 0.03)} ${n(-thick * 0.09)})"/>
    <path d="${arc}" stroke="url(#r)" stroke-width="${n(thick * 0.3)}" transform="translate(${n(-thick * 0.03)} ${n(-thick * 0.2)})"/>
  </g>`;
}

function wall(shape: BasketShape, ramp: Ramp): string {
  const { rim: thick, x, y, rx, ry, base, ground } = shape;
  const { light, base: color, deep, shade } = ramp;
  const [top, bottom] = [rx - thick * 0.12, base * 0.8];
  const tall = ground - y;
  const round = ry * 0.62;
  const foot = ground - round * 0.55;
  const outline = `M${n(x - top)} ${n(y)}C${n(x - top * 1.02)} ${n(y + tall * 0.45)} ${n(x - base * 1.06)} ${n(foot - tall * 0.02)} ${n(x - bottom)} ${n(foot)}C${n(x - bottom * 0.55)} ${n(foot + round * 0.74)} ${n(x + bottom * 0.55)} ${n(foot + round * 0.74)} ${n(x + bottom)} ${n(foot)}C${n(x + base * 1.06)} ${n(foot - tall * 0.02)} ${n(x + top * 1.02)} ${n(y + tall * 0.45)} ${n(x + top)} ${n(y)}A${n(top)} ${n(ry)} 0 0 1 ${n(x - top)} ${n(y)}Z`;
  return `<defs>
    <clipPath id="c"><path d="${outline}"/></clipPath>
    <linearGradient id="w" x1=".1" y1="0" x2=".75" y2="1">${stops([0, mix(light, color, 0.55)], [0.4, color], [0.75, color], [1, deep])}</linearGradient>
    <linearGradient id="e">${stops([0, deep, 0.45], [0.12, deep, 0], [0.7, deep, 0], [1, shade, 0.55])}</linearGradient>
  </defs>
  <path d="${outline}" fill="url(#w)"/>
  <g clip-path="url(#c)">${weave(shape, ramp)}<path d="${outline}" fill="url(#e)"/></g>`;
}

/** Rows of Ones and Zeros around the basket, each a little shifted, as if it was woven from them. */
function weave({ rim: thick, x, y, rx, ry, base, ground }: BasketShape, { light, base: color, shade }: Ramp): string {
  const start = y + thick * 0.35;
  const rows = Math.max(2, Math.round((ground - start) / (thick * 1.12)));
  const pitch = (ground - start) / rows;
  const wide = pitch * 0.66;
  const [one, gap] = [wide * 2.1, wide * 1.42];
  return Array.from({ length: rows + 1 }, (_, row) => {
    const share = row / rows;
    const half = rx + (base * 0.96 - rx) * share * share;
    const at = start + pitch * (row + 0.35);
    const path = `d="M${n(x - half)} ${n(at)}A${n(half)} ${n(ry * (1 - share * 0.3))} 0 0 0 ${n(x + half)} ${n(at)}" stroke-dasharray="${n(one)} ${n(gap)} 0 ${n(gap)}" stroke-dashoffset="${n(row * (one + 2 * gap) * 0.5 + one * 0.4)}"`;
    return `<g fill="none" stroke-linecap="round">
      <path ${path} stroke="${shade}" stroke-opacity=".5" stroke-width="${n(wide)}" transform="translate(${n(wide * 0.08)} ${n(wide * 0.2)})"/>
      <path ${path} stroke="${mix(color, light, 0.26)}" stroke-width="${n(wide)}"/>
      <path ${path} stroke="${light}" stroke-opacity=".75" stroke-width="${n(wide * 0.24)}" transform="translate(${n(-wide * 0.04)} ${n(-wide * 0.2)})"/>
    </g>`;
  }).join('');
}
