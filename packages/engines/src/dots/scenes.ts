// The places where the pictures are at home. They are drawn for the size of the board, so that
// boats swim and houses stand on it, whatever its shape is.
import { Art, mix, RAMPS, scenery, star, type Paint } from '@zero1/art';
import { createRng } from '@zero1/core';
import type { SceneName } from './pictures/define.ts';

interface Place {
  width: number;
  height: number;
  /** Pixels from above to where things stand or swim. */
  ground: number;
}
export interface SceneArt {
  back: string;
  /** Lies in front of the picture, like the water around a boat. */
  front?: string;
}

const SKY: [number, string][] = [[0, '#7CCBFF'], [0.7, '#D6F1FF'], [1, '#F3FBFF']];
const PALE_SKY: [number, string][] = [[0, '#9CC6F5'], [1, '#EAF4FF']];

const fill = (a: Art, stops: [number, string][]) => a.flat(`M0 0H${a.width}V${a.height}H0Z`, a.linear(stops));
/** Things keep the size of a toy on small and on big boards. */
const unit = ({ width, height }: Place) => Math.min(width, height * 1.4) / 700;

function clouds(a: Art, { width: w, height: h }: Place, u: number, low = 0.24) {
  scenery.cloud(a, w * 0.13, h * low, u * 0.8, { opacity: 0.95 });
  scenery.cloud(a, w * 0.88, h * (low - 0.08), u * 0.65, { opacity: 0.9 });
}

/** Hills and what grows on them. */
function land(a: Art, place: Place, paint: Paint, far: Paint, plants: (u: number) => void) {
  const { width: w, height: h, ground: g } = place;
  const u = unit(place);
  scenery.ground(a, [[-20, g - 46 * u], [w * 0.22, g - 92 * u], [w * 0.5, g - 58 * u], [w * 0.78, g - 98 * u], [w + 20, g - 52 * u]], h + 20, far, { haze: ['#D6F1FF', 0.35], rim: 5 * u });
  scenery.ground(a, [[-20, g - 34 * u], [w * 0.25, g - 20 * u], [w * 0.5, g - 14 * u], [w * 0.75, g - 20 * u], [w + 20, g - 34 * u]], h + 20, paint, { rim: 6 * u });
  plants(u);
  a.shadow(w / 2, g, w * 0.26, 16 * u, 0.24, '#14503C');
}

const SCENES: Record<SceneName, (a: Art, place: Place, front: Art) => boolean | void> = {
  meadow(a, place) {
    const { width: w, ground: g } = place;
    fill(a, SKY);
    clouds(a, place, unit(place));
    land(a, place, 'leaf', 'lime', (u) => {
      scenery.tallTree(a, w * 0.06, g - 40 * u, u * 0.9);
      scenery.roundTree(a, w * 0.94, g - 40 * u, u);
      scenery.bush(a, w * 0.17, g - 18 * u, u * 0.6);
      for (const [x, y, paint] of [[0.09, 8, 'coral'], [0.21, 26, 'yellow'], [0.81, 22, 'pink'], [0.92, 6, 'purple']] as const) scenery.flower(a, w * x, g + y * u, u * 0.62, { paint });
      for (const x of [0.03, 0.29, 0.72, 0.86]) scenery.grass(a, w * x, g + 14 * u, u * 0.7);
    });
  },
  snow(a, place) {
    const { width: w, height: h, ground: g } = place;
    fill(a, PALE_SKY);
    clouds(a, place, unit(place));
    land(a, place, 'snow', { light: '#EAF2FF', base: '#CFE0FA', deep: '#AFC6EE', shade: '#8FA9DB' }, (u) => {
      scenery.pine(a, w * 0.07, g - 36 * u, u, { snow: true });
      scenery.pine(a, w * 0.17, g - 26 * u, u * 0.66, { snow: true });
      scenery.pine(a, w * 0.93, g - 36 * u, u * 0.92, { snow: true });
    });
    const rng = createRng(4);
    for (let i = 0; i < 34; i++) a.dot(rng.next() * w, rng.next() * h, 2.5 + rng.next() * 3, 2.5 + rng.next() * 3, '#FFFFFF', 0.85);
  },
  water(a, place, front) {
    const { width: w, height: h, ground: g } = place;
    const u = unit(place);
    fill(a, SKY);
    scenery.sun(a, w * 0.88, h * 0.16, 46 * u);
    scenery.cloud(a, w * 0.14, h * 0.24, u * 0.8, { opacity: 0.95 });
    const wave = (y: number, long: number) => {
      let d = `M${-long} ${y}`;
      for (let x = -long; x < w + long; x += long) d += `q${long / 4} ${-13 * u} ${long / 2} 0t${long / 2} 0`;
      return `${d}V${h + 20}H${-long}Z`;
    };
    a.flat(wave(g - 34 * u, 150 * u), a.linear([[0, '#8BE3EE'], [1, '#2AA5D6']]));
    a.flat(wave(g - 10 * u, 190 * u), a.linear([[0, '#5CCBE6'], [1, '#1F86CF']]));
    front.flat(wave(g + 6 * u, 170 * u), front.linear([[0, '#7FE0F0', 0.88], [0.5, '#2D9FDD', 0.92], [1, '#1B6FC2', 0.96]]));
    for (const [x, y] of [[0.12, 40], [0.36, 58], [0.66, 44], [0.86, 62]] as const) front.line(`M${w * x} ${g + y * u}q${16 * u} ${-8 * u} ${32 * u} 0t${32 * u} 0`, '#FFFFFF', 5 * u, 0.5);
    return true;
  },
  deep(a, place) {
    const { width: w, height: h } = place;
    const u = unit(place);
    fill(a, [[0, '#9AF0EC'], [0.35, '#4CC5E4'], [1, '#2A6FD0']]);
    for (const [x, wide] of [[0.12, 60], [0.4, 90], [0.7, 70]] as const) a.flat(`M${w * x} -10h${wide * u}L${w * x - 60 * u} ${h}h${-wide * 1.6 * u}Z`, '#FFFFFF', 0.13);
    scenery.ground(a, [[-20, h - 46 * u], [w * 0.3, h - 26 * u], [w * 0.65, h - 36 * u], [w + 20, h - 58 * u]], h + 20, 'sand', { rim: 6 * u });
    for (const [x, high, paint] of [[0.05, 170, 'leaf'], [0.1, 120, 'lime'], [0.91, 190, 'leaf'], [0.965, 130, 'turquoise']] as const) {
      a.tube(`M${w * x} ${h - 14 * u}q${-22 * u} ${-high * 0.25 * u} 0 ${-high * 0.5 * u}t0 ${-high * 0.5 * u}`, 17 * u, paint);
    }
    for (const [x, y, r] of [[0.08, 0.3, 11], [0.12, 0.2, 7], [0.93, 0.34, 12], [0.89, 0.22, 8], [0.95, 0.14, 6]] as const) {
      a.dot(w * x, h * y, r * u, r * u, '#FFFFFF', 0.4);
      a.shine(w * x - r * 0.3 * u, h * y - r * 0.35 * u, r * 0.35 * u, r * 0.22 * u, -35, 0.9);
    }
  },
  sky(a, place) {
    const { width: w, height: h } = place;
    const u = unit(place);
    fill(a, SKY);
    for (const [x, y, s] of [[0.1, 0.26, 0.9], [0.9, 0.4, 0.8], [0.14, 0.82, 1.1], [0.84, 0.92, 1.25], [0.46, 0.99, 1]] as const) scenery.cloud(a, w * x, h * y, u * s, { opacity: 0.95 });
  },
  space(a, place) {
    const { width: w, height: h } = place;
    const u = unit(place);
    fill(a, [[0, '#3A2F96'], [0.55, '#5B45C4'], [1, '#8E5FD9']]);
    a.flat(`M0 0H${w}V${h}H0Z`, a.radial([[0, '#C6A8FF', 0.55], [1, '#C6A8FF', 0]]));
    const rng = createRng(9);
    scenery.sparkles(a, Array.from({ length: 46 }, (_, i): [number, number, number] => [rng.next() * w, rng.next() * h, (i % 7 === 0 ? 6 : 2 + rng.next() * 2) * Math.max(0.8, u)]), '#FFF6D6');
    a.ball(w * 0.9, h * 0.2, 34 * u, 34 * u, 'coral');
    a.line(`M${w * 0.9 - 58 * u} ${h * 0.2 + 16 * u}Q${w * 0.9} ${h * 0.2 + 28 * u} ${w * 0.9 + 58 * u} ${h * 0.2 - 16 * u}`, RAMPS.yellow.light, 8 * u, 0.95);
    a.ball(w * 0.08, h * 0.82, 26 * u, 26 * u, 'turquoise');
  },
  party(a, place) {
    const { width: w, height: h } = place;
    const u = unit(place);
    fill(a, [[0, '#FFE9A8'], [1, '#FFC2D6']]);
    const far = w + h;
    const [x, y] = [w / 2, h * 0.5];
    for (let i = 0; i < 12; i++) {
      const [from, to] = [(i * Math.PI) / 6, (i * Math.PI) / 6 + Math.PI / 12];
      a.flat(`M${x} ${y}L${x + Math.cos(from) * far} ${y + Math.sin(from) * far}L${x + Math.cos(to) * far} ${y + Math.sin(to) * far}Z`, '#FFFFFF', 0.3);
    }
    const rng = createRng(12);
    const colors = [RAMPS.coral.base, RAMPS.turquoise.base, RAMPS.purple.base, RAMPS.yellow.base, '#FFFFFF'];
    for (let i = 0; i < 30; i++) {
      const at: [number, number] = [rng.next() * w, rng.next() * h];
      if (i % 5 === 0) a.flat(star(...at, 15 * u, 7 * u), mix(colors[i % 4], '#FFFFFF', 0.25));
      else a.dot(...at, 5 * u, 11 * u, colors[i % 5], 0.9, rng.int(0, 180));
    }
  },
};

export function drawScene(name: SceneName, place: Place): SceneArt {
  const [width, height] = [Math.round(place.width), Math.round(place.height)];
  const [back, front] = [new Art(`dots-${name}`, width, height), new Art(`dots-${name}-front`, width, height)];
  const hasFront = SCENES[name](back, { ...place, width, height }, front);
  return { back: back.toSvg(), front: hasFront ? front.toSvg() : undefined };
}
