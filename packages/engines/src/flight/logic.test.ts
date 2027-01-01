import { createRng, EMPTY_CATALOG, zActivity, type Difficulty, type Lang, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { ARABIC_NAMES, alphabetOf } from './alphabet.ts';
import { planSky, type SkyPlan } from './layout.ts';
import { LANDS, landOf } from './Lands.tsx';
import { flight, type FlightRound } from './logic.ts';
import { choose, cloudAt, createWorld, isDone, isOnCraft, isTooEarly, step, steerTo, type World } from './world.ts';

const RULES = zActivity.shape.rules.parse(undefined);
const LEVELS: Difficulty[] = [1, 2, 3];
const LANGUAGES: Lang[] = ['en', 'fr', 'ar'];
const SEEDS = Array.from({ length: 12 }, (_, i) => i + 1);
const SCREENS = [[340, 380], [360, 420], [560, 250], [700, 560], [1010, 620], [1500, 900]];
const DT = 1 / 60;

const plan = (preset: Record<string, unknown>, difficulty: Difficulty, seed = 1, lang: Lang = 'en', rounds: number | null = null): FlightRound[] => {
  const context: PlanContext = { lang, numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined, rules: { ...RULES, rounds } };
  return flight.plan(flight.createConfig({ resources: [], catalog: EMPTY_CATALOG, preset }), context);
};
const PRESETS = [{ mode: 'letters' }, { mode: 'letters', letters: 'small' }, { mode: 'numbers' }, { mode: 'steps' }, ...[2, 7, 12].map((table) => ({ mode: 'steps', table }))];
const allRounds = () => PRESETS.flatMap((preset) => LEVELS.flatMap((level) => SEEDS.flatMap((seed) => LANGUAGES.flatMap((lang) => plan(preset, level, seed, lang)))));

describe('the string of flags', () => {
  it('has 26 letters, and 28 in Arabic, each with a name', () => {
    expect(alphabetOf('fr', false).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    expect(alphabetOf('ar', false)).toHaveLength(28);
    expect(new Set(alphabetOf('ar', false)).size).toBe(28);
    for (const letter of alphabetOf('ar', false)) expect(ARABIC_NAMES[letter]).toBeTruthy();
  });

  it('follows the alphabet or its rule, and something is there to begin with unless it begins at the beginning', () => {
    for (const lang of LANGUAGES) {
      const alphabet = alphabetOf(lang, false).join('');
      for (const level of LEVELS) {
        for (const seed of SEEDS) {
          for (const { signs, given } of plan({ mode: 'letters' }, level, seed, lang)) {
            const row = signs.join('');
            expect(alphabet.includes(row) || [...alphabet].toReversed().join('').includes(row), row).toBe(true);
            if (given === 0) expect(row[0]).toBe(alphabet[0]);
          }
        }
      }
    }
    for (const { signs, rule, given } of LEVELS.flatMap((level) => SEEDS.flatMap((seed) => plan({ mode: 'steps' }, level, seed)))) {
      expect(given).toBe(2);
      signs.slice(1).forEach((sign, i) => expect(Number(sign) - Number(signs[i])).toBe(rule));
    }
  });

  it('goes through the whole alphabet in the second level', () => {
    for (const lang of LANGUAGES) expect(new Set(plan({ mode: 'letters' }, 2, 1, lang).flatMap(({ signs }) => signs)).size).toBe(alphabetOf(lang, false).length);
  });

  it('teaches the table of a number', () => {
    expect(plan({ mode: 'steps', table: 7 }, 2)[0].signs.slice(0, 9)).toEqual([7, 14, 21, 28, 35, 42, 49, 56, 63]);
    for (const seed of SEEDS) {
      for (const { signs } of LEVELS.flatMap((level) => plan({ mode: 'steps', table: 7 }, level, seed))) for (const sign of signs) expect([...Array(12).keys()].map((i) => 7 * (i + 1))).toContain(sign);
    }
  });

  it('stays small and positive, and never offers the right sign twice', () => {
    for (const { signs, given, decoys, clouds } of allRounds()) {
      expect(signs.length).toBeLessThanOrEqual(12);
      expect(new Set(signs).size).toBe(signs.length);
      expect(decoys).toHaveLength(signs.length - given);
      decoys.forEach((others, i) => {
        expect(others).not.toContain(signs[given + i]);
        expect(new Set(others).size).toBe(others.length);
        expect(others.length).toBeGreaterThanOrEqual(Math.max(4, clouds - 1));
      });
      for (const sign of [...signs, ...decoys.flat()]) if (typeof sign === 'number') expect(sign > 0 && sign <= 1100 && Number.isInteger(sign)).toBe(true);
    }
  });

  it('never speaks of the usual order when some rounds go backwards', () => {
    for (const mode of ['letters', 'numbers', 'steps']) {
      const config = flight.createConfig({ resources: [], catalog: EMPTY_CATALOG, preset: { mode } });
      for (const level of LEVELS) {
        const rounds = plan({ mode }, level);
        const isBackwards = rounds.some(({ signs }) => signs.join() === signs.toSorted((a, b) => (typeof a === 'number' ? b as number - a : String(b).localeCompare(a))).join());
        if (isBackwards) expect(flight.instructions(config, level).en).toContain('comes next?');
      }
    }
  });

  it('says so when a round goes backwards, in every alphabet', () => {
    for (const preset of PRESETS) {
      const config = flight.createConfig({ resources: [], catalog: EMPTY_CATALOG, preset });
      for (const lang of LANGUAGES) {
        for (const round of plan(preset, 3, 2, lang)) {
          const line = alphabetOf(lang, true).join('');
          const [one, two] = round.signs;
          const isBack = typeof one === 'number' ? one > Number(two) : line.indexOf(one.toLowerCase()) > line.indexOf(String(two).toLowerCase());
          expect(flight.instructions(config, 3, round).en?.includes('backwards'), `${one} ${two}`).toBe(isBack);
        }
      }
    }
  });

  it('flies over every land in every level, and begins somewhere else each time', () => {
    for (const level of LEVELS) expect(new Set(LANDS.map((_, round) => landOf(round, level))).size).toBe(LANDS.length);
    expect(new Set(LEVELS.map((level) => landOf(0, level))).size).toBe(LEVELS.length);
  });

  it('can be as long and as full as a teacher wants', () => {
    const most = { flags: 10, clouds: 5, steps: [1, 100, -10, 25] };
    for (const mode of ['letters', 'numbers', 'steps']) expect(plan({ mode, levels: { 1: most, 2: most, 3: most } }, 3, 4, 'en', 7)).toHaveLength(7);
  });
});

/** Every arrangement at every size of the screen. */
const skies = (): [FlightRound, SkyPlan][] =>
  LEVELS.flatMap((level) => ['balloon', 'plane'].flatMap((craft) => [2, 3, 4, 5].flatMap((clouds) => {
    const [round] = plan({ mode: 'steps', levels: { [level]: { craft, clouds } } }, level, clouds);
    return SCREENS.map(([width, height]): [FlightRound, SkyPlan] => [round, planSky({ width, height }, round)]);
  })));

describe('the room in the sky', () => {
  it('is big enough for fingers and inside the screen', () => {
    for (const [round, sky] of skies()) {
      const what = `${sky.width} x ${sky.height}, ${round.clouds} clouds`;
      expect(sky.cloud.width, what).toBeGreaterThanOrEqual(74);
      expect(sky.cloud.height, what).toBeGreaterThanOrEqual(49);
      const flags = Math.max(...sky.flags.map(({ y }) => y + sky.flag.height));
      expect(sky.rows[0] - sky.bob - sky.cloud.height / 2, what).toBeGreaterThanOrEqual(flags - 1);
      expect(sky.rows.at(-1)! + sky.bob + sky.cloud.height / 2, what).toBeLessThanOrEqual(sky.height);
      for (const { x } of sky.flags) expect(x > sky.flag.width / 2 && x < sky.width - sky.flag.width / 2, what).toBe(true);
      expect(sky.rows.length * sky.cols).toBeGreaterThanOrEqual(round.clouds);
      expect(sky.rows.length, what).toBeGreaterThan(1);
    }
  });
});

const right = ({ clouds }: World) => clouds.find(({ isRight }) => isRight)!;
/** Seconds until something is true. */
function until(world: World, isTrue: (happening: ReturnType<typeof step>) => boolean, longest = 60): number {
  for (let time = 0; time < longest; time += DT) if (isTrue(step(world, DT))) return time;
  throw new Error('It never happened');
}

describe('the flight', () => {
  it('always has exactly one right cloud, and clouds never touch each other', () => {
    for (const [round, sky] of skies()) {
      const world = createWorld(round, sky, false);
      let [unfair, touching] = [0, 0];
      // Nobody steers, so everything flies by.
      for (let time = 0; time < 40; time += DT) {
        step(world, DT);
        if (isDone(world)) break;
        if (world.clouds.filter(({ isRight }) => isRight).length !== 1 || new Set(world.clouds.map(({ sign }) => sign)).size !== round.clouds) unfair++;
        world.clouds.forEach((one, i) => world.clouds.slice(i + 1).forEach((other) => {
          if (Math.abs(one.x - other.x) < sky.cloud.width && Math.abs(one.y - other.y) < sky.cloud.height) touching++;
        }));
      }
      expect([unfair, touching]).toEqual([0, 0]);
    }
  });

  it('brings a missed cloud back within a few seconds', () => {
    for (const [round, sky] of skies()) {
      const world = createWorld(round, sky, false);
      const { next } = world;
      // Out of everybody's way.
      const hide = () => Object.assign(world.plane, { x: -9999, vx: 0 });
      until(world, (happening) => (hide(), happening?.type === 'missed'));
      const back = until(world, () => (hide(), right(world).x < sky.width - sky.cloud.width / 2));
      expect(back).toBeLessThan(2);
      expect(world.next).toBe(next);
    }
  });

  it('is won by tapping, whatever the order of the clouds', () => {
    for (const [round, sky] of skies()) {
      const world = createWorld(round, sky, false);
      let bumps = 0;
      until(world, (happening) => {
        if (happening?.type === 'bumped') bumps++;
        if (!isDone(world) && world.chosen === null && world.age > 0.5) choose(world, right(world).id);
        return isDone(world);
      }, 90);
      expect(bumps).toBe(0);
    }
  });

  it('is won by steering with a finger, without a single wrong cloud', () => {
    for (const [round, sky] of skies()) {
      const world = createWorld(round, sky, false);
      let bumps = 0;
      until(world, (happening) => {
        if (happening?.type === 'bumped') bumps++;
        if (!isDone(world) && right(world).x < sky.width - sky.cloud.width / 2) steerTo(world, right(world));
        return isDone(world);
      }, 90);
      expect(bumps).toBe(0);
    }
  });

  it('is won in calm mode, where nothing moves until somebody chooses', () => {
    for (const [round, sky] of skies()) {
      const world = createWorld(round, sky, true);
      const before = structuredClone(world.clouds);
      for (let i = 0; i < 300; i++) step(world, DT);
      expect(world.clouds).toEqual(before);
      for (const { x } of world.clouds) expect(x - sky.cloud.width / 2 > 0 && x + sky.cloud.width / 2 <= sky.width).toBe(true);
      until(world, () => {
        if (!isDone(world) && world.chosen === null) choose(world, right(world).id);
        return isDone(world);
      });
    }
  });

  it('lets a wrong cloud wobble once, and the right one is still there', () => {
    for (const [round, sky] of skies()) {
      const world = createWorld(round, sky, false);
      until(world, () => world.age > 1);
      const wrong = world.clouds.find(({ isRight }) => !isRight)!;
      choose(world, wrong.id);
      expect(until(world, (happening) => happening?.type === 'bumped')).toBeLessThan(3);
      expect(wrong.isPuffed).toBe(true);
      expect(world.next).toBe(round.given);
      choose(world, right(world).id);
      expect(until(world, (happening) => happening?.type === 'arrived')).toBeLessThan(3);
    }
  });

  it('lets everything pass while nobody steers: no mistakes, and nothing for free', () => {
    for (const [round, sky] of skies()) {
      const world = createWorld(round, sky, false);
      for (let time = 0; time < 40; time += DT) if (!['missed', undefined].includes(step(world, DT)?.type)) throw new Error('The plane played alone');
    }
  });

  it('makes nobody guilty of a cloud that drifts into a waiting plane, but of one that was steered into', () => {
    let bumps = 0;
    for (const [round, sky] of skies()) {
      const waiting = createWorld(round, sky, false);
      const wrong = waiting.clouds.find(({ isRight }) => !isRight)!;
      until(waiting, () => wrong.x < sky.width * 0.8);
      steerTo(waiting, { x: sky.home.x, y: wrong.level });
      until(waiting, (happening) => {
        if (happening?.type === 'bumped') throw new Error('The plane only waited');
        return wrong.x < 0 || waiting.wave > 1;
      });

      // Into the gap in front of it, just before it comes.
      const gap = createWorld(round, sky, false);
      const next = gap.clouds.find(({ isRight }) => !isRight)!;
      until(gap, () => next.x < sky.width * 0.8);
      steerTo(gap, { x: next.x - sky.cloud.width * 0.7, y: next.level });
      until(gap, (happening) => {
        if (happening?.type === 'bumped' && happening.cloud === next) throw new Error('It drifted into the plane');
        return next.x < 0 || gap.wave > 1;
      });

      const steered = createWorld(round, sky, false);
      const other = steered.clouds.find(({ isRight }) => !isRight)!;
      until(steered, (happening) => {
        if (steered.age > 1) steerTo(steered, other);
        if (happening?.type === 'bumped') bumps++;
        return happening !== null;
      });
    }
    // Now and then the right one is on the way there.
    expect(bumps).toBeGreaterThan(skies().length * 0.9);
  });

  it('forgives a second quick tap when the clouds have just changed', () => {
    const [round, sky] = skies()[0];
    const world = createWorld(round, sky, true);
    expect(isTooEarly(world)).toBe(false);
    choose(world, right(world).id);
    until(world, (happening) => happening?.type === 'arrived');
    expect(isTooEarly(world)).toBe(true);
    expect(until(world, () => !isTooEarly(world))).toBeLessThan(0.5);
  });

  it('takes a tap for the right cloud when that has just rushed on', () => {
    for (const [round, sky] of skies()) {
      const world = createWorld(round, sky, false);
      until(world, () => world.age > 0.5);
      const seen = { x: right(world).x, y: right(world).y };
      for (let i = 0; i < 9; i++) step(world, DT);
      expect(cloudAt(world, seen)).toBe(right(world));
    }
  });

  it('counts a wrong cloud once, however often it is tapped', () => {
    for (const [round, sky] of skies()) {
      const world = createWorld(round, sky, true);
      const wrong = world.clouds.find(({ isRight }) => !isRight)!;
      let bumps = 0;
      for (let i = 0; i < 400; i++) {
        if (i % 10 === 0) choose(world, wrong.id);
        if (step(world, DT)?.type === 'bumped') bumps++;
      }
      expect(bumps).toBe(1);
    }
  });

  it('has a plane to tap that lies on none of the clouds that wait', () => {
    for (const [round, sky] of skies()) {
      const world = createWorld(round, sky, true);
      const middle = { x: world.plane.x + (0.5 - sky.nose.x) * sky.craft.width, y: world.plane.y + (0.5 - sky.nose.y) * sky.craft.height };
      expect(isOnCraft(world, middle)).toBe(true);
      expect(cloudAt(world, middle)).toBeUndefined();
      for (const cloud of world.clouds) expect(isOnCraft(world, cloud)).toBe(false);
    }
  });

  it('may fly across a wrong cloud on its way to another place', () => {
    for (const [round, sky] of skies()) {
      const world = createWorld(round, sky, false);
      const wrong = world.clouds.find(({ isRight }) => !isRight)!;
      until(world, () => world.age > 1.5);
      const { x, level } = wrong;
      // From above to below in a fifth of a second, as a mouse does.
      for (let i = 0; i <= 12; i++) {
        steerTo(world, { x, y: level + (i / 6 - 1) * sky.cloud.height });
        if (step(world, DT)?.type === 'bumped') throw new Error('It was only on the way');
      }
    }
  });

  it('flies the same way for the same seed', () => {
    const [round, sky] = skies()[5];
    const fly = () => {
      const world = createWorld(round, sky, false);
      for (let time = 0; time < 20; time += DT) step(world, DT);
      return JSON.stringify([world.clouds, world.plane]);
    };
    expect(fly()).toBe(fly());
  });
});
