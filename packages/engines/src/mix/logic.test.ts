import { describe, expect, it } from 'vitest';
import { createRng, type Difficulty } from '@zero1/core';
import { adviseDrop, adviseLamp, canBecomeRight } from './advice.ts';
import { distance, toLab, toPixel } from './color.ts';
import { drawGlow, shapesOf } from './glow.ts';
import { planLightStage, planPaintStage, type Box } from './layout.ts';
import { mix } from './logic.ts';
import { nameOf } from './names.ts';
import { dropsIn, mixPaint, only, PAINTS, recipesOf, type Recipe } from './pigments.ts';
import { drawPool } from './pool.ts';
import { planLight, planPaint, rightRecipes, roomFor } from './rounds.ts';
import { addLights, lightsOf } from './spots.ts';
import { placeOf } from './usePool.ts';

const LEVELS = [1, 2, 3] as Difficulty[];
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const { levels } = mix.schema.parse({});
/** Red, yellow, blue, white, black. */
const named = (...recipe: number[]) => nameOf(mixPaint(recipe));
const hue = (recipe: Recipe) => {
  const [, a, b] = toLab(mixPaint(recipe));
  // Counted from violet, so that blue comes after yellow.
  return ((Math.atan2(b, a) * 180) / Math.PI + 360 + 50) % 360;
};

describe('paint mixes like paint', () => {
  it('makes the colours that every painter knows', () => {
    expect(PAINTS.map((paint) => nameOf(mixPaint(only(paint))))).toEqual(['red', 'yellow', 'blue', 'white', 'black']);
    expect([named(1, 1), named(0, 1, 1), named(1, 0, 1)].map(String)).toEqual(['orange', 'green', 'violet']);
    expect([named(1, 1, 1, 0, 0), named(1, 0, 0, 1, 0), named(0, 0, 1, 1, 0), named(0, 1, 0, 1, 0), named(0, 0, 0, 1, 1)]).toEqual(['brown', 'pink', 'lightBlue', 'lightYellow', 'grey']);
    expect([named(1, 0, 0, 0, 1), named(0, 0, 1, 0, 1), named(0, 1, 1, 1, 0), named(1, 0, 1, 1, 0), named(0, 1, 0, 0, 1), named(1, 1, 0, 1, 0), named(1, 1, 0, 0, 1)]).toEqual(['darkRed', 'darkBlue', 'lightGreen', 'lilac', 'olive', 'peach', 'brown']);
  });

  it('gives a real green, not the grey of a computer that takes the middle', () => {
    const [r, g, b] = toPixel(mixPaint([0, 1, 1, 0, 0]));
    expect(g).toBeGreaterThan(Math.max(r, b) + 60);
  });

  it('knows only proportions, so 2 and 2 drops are the same as 1 and 1', () => {
    for (const recipe of recipesOf(PAINTS, 3)) expect(distance(mixPaint(recipe), mixPaint(recipe.map((drops) => drops * 2)))).toBeLessThan(1e-6);
  });

  it('goes on in the same direction with every drop', () => {
    for (const [one, other] of [[0, 1], [1, 2]]) {
      const hues = [[4, 1], [3, 1], [2, 1], [1, 1], [1, 2], [1, 3], [1, 4]].map(([a, b]) => hue(PAINTS.map((_, i) => (i === one ? a : i === other ? b : 0))));
      expect(hues).toEqual([...hues].sort((a, b) => a - b));
    }
    const light = (recipe: Recipe) => toLab(mixPaint(recipe))[0];
    for (const paint of PAINTS.slice(0, 3)) {
      const whiter = [0, 1, 2, 3].map((white) => light(only(paint).map((drops, i) => drops + (i === 3 ? white : 0))));
      const darker = [0, 1, 2, 3].map((black) => -light(only(paint).map((drops, i) => drops + (i === 4 ? black : 0))));
      if (paint !== 'yellow') expect(whiter).toEqual([...whiter].sort((a, b) => a - b));
      expect(darker).toEqual([...darker].sort((a, b) => a - b));
    }
  });

  it('stays among the colours of a screen', () => {
    for (const recipe of recipesOf(PAINTS, 6)) for (const light of mixPaint(recipe)) expect(light >= 0 && light <= 1).toBe(true);
  });
});

describe('light adds up', () => {
  it('makes yellow, turquoise and pink of two lamps, and white of three', () => {
    const names = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [0, 1, 1], [1, 0, 1], [1, 1, 1]].map((lights) => nameOf(addLights(lights, 1)));
    expect(names).toEqual(['red', 'green', 'blue', 'yellow', 'turquoise', 'pink', 'white']);
    expect(toPixel(addLights([1, 1, 1], 1))).toEqual([255, 255, 255]);
  });

  it('is never darker with more light', () => {
    for (const lights of lightsOf(3)) {
      for (const lamp of [0, 1, 2]) {
        const more = addLights(lights.map((step, i) => (i === lamp ? Math.min(3, step + 1) : step)), 3);
        addLights(lights, 3).forEach((light, channel) => expect(more[channel]).toBeGreaterThanOrEqual(light - 1e-9));
      }
    }
  });

  it('shows eight colours on the cloth, and the brightest in the middle', () => {
    const [width, height] = [120, 80];
    const image = { width, height, data: new Uint8ClampedArray(width * height * 4) } as unknown as ImageData;
    drawGlow(image, shapesOf(width, height), [1, 1, 1], 1);
    const at = (x: number, y: number) => Array.from(image.data.slice((y * width + x) * 4, (y * width + x) * 4 + 3));
    expect(at(60, 40)).toEqual([255, 255, 255]);
    expect(at(1, 1)).toEqual(toPixel(addLights([0, 0, 0], 1)));
    expect(new Set(Array.from({ length: width * height }, (_, i) => at(i % width, Math.floor(i / width)).join())).size).toBeGreaterThan(7);
  });
});

describe('the rounds', () => {
  const paintOf = (level: Difficulty, seed: number, count: number = levels[level].rounds) => planPaint(createRng(seed), levels[level], count, level);

  it('begin with orange, green and purple', () => {
    for (const seed of SEEDS) expect(paintOf(1, seed).map(({ wanted }) => nameOf(mixPaint(wanted))).sort()).toEqual(['green', 'orange', 'violet']);
  });

  it('ask for the simplest recipe of a colour, and whatever is not right can be seen', () => {
    for (const level of LEVELS) {
      for (const seed of SEEDS) {
        for (const round of paintOf(level, seed)) {
          const rights = rightRecipes(round);
          expect(dropsIn(rights[0])).toBe(dropsIn(round.wanted));
          expect(dropsIn(round.wanted)).toBeLessThanOrEqual(levels[level].drops);
          expect(rights.every((recipe) => dropsIn(recipe) <= round.room)).toBe(true);
          const [goal, right] = [mixPaint(round.wanted), new Set(rights.map(String))];
          // Everything that counts as different is at least four steps of colour away: side by side everybody sees that.
          for (const recipe of recipesOf(round.tubes, round.room)) if (!right.has(String(recipe))) expect(distance(mixPaint(recipe), goal)).toBeGreaterThanOrEqual(4);
          // The same proportions are always right.
          for (let times = 2; times * dropsIn(round.wanted) <= round.room; times++) expect(right.has(String(round.wanted.map((drops) => drops * times)))).toBe(true);
          // A single paint never does.
          expect(rights.some((recipe) => recipe.filter((drops) => drops > 0).length < 2)).toBe(false);
        }
      }
    }
  });

  it('use white from level 2 and black at level 3, and need more drops towards the end', () => {
    const uses = (level: Difficulty, paint: number) => SEEDS.filter((seed) => paintOf(level, seed).some(({ wanted }) => wanted[paint] > 0)).length;
    expect([uses(1, 3), uses(1, 4), uses(2, 4)]).toEqual([0, 0, 0]);
    expect(uses(2, 3)).toBeGreaterThan(40);
    expect(uses(3, 4)).toBeGreaterThan(40);
    for (const level of [2, 3] as Difficulty[]) {
      const sum = (at: number) => SEEDS.reduce((sum, seed) => sum + dropsIn(paintOf(level, seed).at(at)!.wanted), 0);
      expect(sum(-1)).toBeGreaterThan(sum(0));
    }
  });

  it('never ask for the same colour twice in a row, however many rounds a teacher wants', () => {
    for (const level of LEVELS) {
      for (const seed of SEEDS.slice(0, 10)) {
        const paints = paintOf(level, seed, 20).map(({ wanted }) => String(wanted));
        const lights = planLight(createRng(seed), levels[level].steps, 20, level).map(({ wanted }) => String(wanted));
        for (const all of [paints, lights]) {
          expect(all).toHaveLength(20);
          expect(all.filter((one, i) => one === all[i - 1])).toEqual([]);
        }
      }
    }
  });

  it('end with the white light at level 1, after all pairs', () => {
    for (const seed of SEEDS) {
      const wanted = planLight(createRng(seed), 1, 5, 1).map((round) => round.wanted);
      expect(wanted.map((lights) => dropsIn(lights))).toEqual([1, 2, 2, 2, 3]);
      expect(new Set(wanted.map(String)).size).toBe(5);
    }
    for (const count of [1, 2, 3, 4, 7]) expect(planLight(createRng(1), 1, count, 1)).toHaveLength(count);
  });

  it('have one right setting of the lamps, and nothing else that looks like it', () => {
    for (const steps of [1, 2, 3, 4, 5]) {
      for (const level of LEVELS) {
        for (const { wanted, tolerance } of planLight(createRng(steps * 10 + level), steps, 20, level)) {
          const goal = addLights(wanted, steps);
          for (const lights of lightsOf(steps)) if (String(lights) !== String(wanted)) expect(distance(addLights(lights, steps), goal)).toBeGreaterThanOrEqual(tolerance);
        }
      }
    }
  });

  it('are there with every number of drops and every choice of tubes', () => {
    for (const drops of [2, 3, 4, 5, 6]) for (const white of [true, false]) for (const black of [true, false]) for (const level of LEVELS) {
      expect(planPaint(createRng(drops), { drops, white, black }, 6, level)).toHaveLength(6);
    }
  });
});

describe('help', () => {
  it('leads from any muddle to the right colour, one drop at a time', () => {
    const rng = createRng(5);
    for (const level of LEVELS) {
      for (const round of planPaint(createRng(level), levels[level], 8, level)) {
        const rights = rightRecipes(round);
        let now = rng.pick(recipesOf(round.tubes, round.room));
        for (let steps = 0; ; steps++) {
          const advice = adviseDrop(rights, now);
          if (!advice) break;
          now = now.map((drops, i) => drops + (i === advice.index ? (advice.way === 'more' ? 1 : -1) : 0));
          expect(dropsIn(now)).toBeLessThanOrEqual(round.room);
          expect(steps).toBeLessThan(15);
        }
        expect(rights.map(String)).toContain(String(now));
      }
    }
  });

  it('tells half a recipe from a mistake', () => {
    const rights = rightRecipes({ tubes: ['red', 'yellow', 'blue'], room: 2, wanted: [0, 1, 1, 0, 0], tolerance: 6 });
    expect(rights).toEqual([[0, 1, 1, 0, 0]]);
    expect([[0, 1, 0, 0, 0], [1, 0, 0, 0, 0], [0, 2, 0, 0, 0]].map((now) => canBecomeRight(rights, now))).toEqual([true, false, false]);
  });

  it('names the lamp that is farthest off', () => {
    expect(adviseLamp([3, 0, 5], [2, 0, 1])).toEqual({ index: 2, way: 'more' });
    expect(adviseLamp([3, 0, 5], [3, 2, 5])).toEqual({ index: 1, way: 'less' });
    expect(adviseLamp([3, 0, 5], [3, 0, 5])).toBeNull();
  });
});

describe('the stage', () => {
  const SIZES = [[340, 380], [360, 420], [390, 600], [560, 250], [640, 300], [760, 600], [1000, 600], [1500, 900]];
  const isInside = (box: Box, width: number, height: number) => box.x >= -1 && box.y >= -1 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1;
  const overlap = (a: Box, b: Box) => a.x + 1 < b.x + b.width && b.x + 1 < a.x + a.width && a.y + 1 < b.y + b.height && b.y + 1 < a.y + a.height;

  it('has room for everything on every screen', () => {
    for (const [width, height] of SIZES) {
      for (const scale of [1, 1.4, 1.6]) {
        for (const tubes of [3, 5]) {
          const { friend, bubble, shelf, palette, sponge, tally } = planPaintStage({ width, height, scale, tubes });
          const all = [friend, bubble, shelf, palette];
          for (const box of [...all, sponge]) expect(isInside(box, width, height), `${width}x${height} ${JSON.stringify(box)}`).toBe(true);
          all.forEach((a, i) => all.slice(i + 1).forEach((b) => expect(overlap(a, b), `${width}x${height}`).toBe(false)));
          expect(palette.height).toBeGreaterThan(90);
          expect(shelf.width / tubes).toBeGreaterThan(56);
          expect(tally).toBeGreaterThanOrEqual(44);
        }
        for (const hasButtons of [true, false]) {
          const { friend, lamps, lamp, button, wall } = planLightStage({ width, height, scale, hasButtons });
          for (const box of [friend, wall, ...lamps]) expect(isInside(box, width, height), `${width}x${height} ${JSON.stringify(box)}`).toBe(true);
          expect(lamp).toBeGreaterThanOrEqual(64);
          if (hasButtons) expect(button).toBeGreaterThanOrEqual(48);
          expect(friend.height).toBeGreaterThan(80);
        }
      }
    }
  });

  it('keeps every drop inside the well', () => {
    for (const drops of [2, 3, 4, 5, 6]) {
      const room = roomFor(drops);
      for (let mixed = 0; mixed < room; mixed++) for (let i = 0; i < room - mixed; i++) {
        const { x, y } = placeOf(mixed, i, room);
        expect(Math.hypot(x, y)).toBeLessThan(0.75);
      }
    }
  });

  it('draws paint where the drops are, and one colour when it is stirred', () => {
    const image = { width: 60, height: 40, data: new Uint8ClampedArray(60 * 40 * 4) } as unknown as ImageData;
    const [yellow, blue, green] = [mixPaint([0, 1, 0, 0, 0]), mixPaint([0, 0, 1, 0, 0]), mixPaint([0, 1, 1, 0, 0])];
    const blobs = [{ x: -0.4, y: 0, size: 0.4, color: yellow }, { x: 0.4, y: 0, size: 0.4, color: blue }];
    const at = (x: number, y: number) => Array.from(image.data.slice((y * 60 + x) * 4, (y * 60 + x) * 4 + 4));
    drawPool(image, { blobs, mixed: green, stirred: 0, turned: 0 });
    expect(at(1, 1)[3]).toBe(0);
    expect(at(18, 20)[0]).toBeGreaterThan(180);
    expect(at(42, 20)[2]).toBeGreaterThan(180);
    drawPool(image, { blobs, mixed: green, stirred: 1, turned: 0 });
    expect(at(30, 22)[1]).toBeGreaterThan(Math.max(at(30, 22)[0], at(30, 22)[2]) + 40);
  });
});
