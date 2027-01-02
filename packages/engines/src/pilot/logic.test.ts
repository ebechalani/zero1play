// The three worlds without a screen: every scene can be won, and the ship never leaves it.
import { createRng, type Difficulty } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { sightOf } from './Compass.tsx';
import { FASTEST, divePilot, isOpen, newSubmarine, shift, stepSubmarine, turnRudder, type Submarine } from './dive.ts';
import { DT, heightAt, NOTHING, type Held } from './flight.ts';
import { dangerOf, LAND_ROOM, landPilot, landScene, moodOf, newLander, padAt, REAL_PULL, SHIP, stepLander, type LandRound, type Place, type Room } from './land.ts';
import { planConsole } from './layout.ts';
import { pilot, type Mode, type PilotRound } from './logic.ts';
import { CRAFT, flyOn, newCraft, planetsScene, planRoute, pullAt, routePilot, SPACE, stepCraft, type PlanetsRound } from './planets.ts';
import { roomAt, SEA, seaScene, SUB, type DiveRound } from './sea.ts';
import { factOf } from './strings.ts';

/** These tests play whole games or compare everything with everything. A busy computer may need long for that. */
const LONG = { timeout: 90_000 };

const LEVELS: Difficulty[] = [1, 2, 3];
const plan = (mode: Mode, difficulty: Difficulty, seed: number, rounds: number | null = null) =>
  pilot.plan(pilot.schema.parse({ mode }), { difficulty, rng: createRng(seed), rules: { rounds } } as never);
const seeds = (count: number) => Array.from({ length: count }, (_, i) => i + 1);
/** Everything that the levels bring in these games, with the level of each round. */
const all = <R extends PilotRound>(mode: R['mode'], games: number) =>
  LEVELS.flatMap((level) => seeds(games).flatMap((seed) => (plan(mode, level, seed) as R[]).map((round) => ({ level, round }))));
/** The lowest and highest value of something over a whole flight. One look at the end is much quicker than one at every step. */
const span = () => {
  const range = { min: Infinity, max: -Infinity };
  return { range, see: (value: number) => ([range.min, range.max] = [Math.min(range.min, value), Math.max(range.max, value)]) };
};
const steps = (seconds: number) => Math.round(seconds / DT);

describe('landing', () => {
  const base: LandRound = { mode: 'land', seed: 5, place: 'moon', sideways: false, pad: 30, hills: false, moving: false, height: 50, fact: 0 };
  /** A phone held upright, a laptop, and a very wide board. */
  const ROOMS: Room[] = [LAND_ROOM, { left: 0, right: 120, top: -50 }, { left: -70, right: 190, top: 0 }];

  it('is won softly and without a bounce by a good pilot, in every window, and the ship stays in the picture', LONG, () => {
    for (const { round } of all<LandRound>('land', 5)) {
      const scene = landScene(round);
      for (const room of ROOMS) {
        const [x, y] = [span(), span()];
        let ship = stepLander(scene, newLander(scene, room), { up: true }, room);
        for (let i = 0; i < steps(60) && ship.phase !== 'arrived'; i++) {
          ship = stepLander(scene, ship, landPilot(scene, ship), room);
          x.see(ship.x);
          y.see(ship.y);
        }
        expect(x.range.min - SHIP.side).toBeGreaterThanOrEqual(room.left);
        expect(x.range.max + SHIP.side).toBeLessThanOrEqual(room.right);
        expect(y.range.min - SHIP.height).toBeGreaterThanOrEqual(room.top);
        expect([ship.phase, ship.bumps, ship.isSoft], JSON.stringify(round)).toEqual(['arrived', 0, true]);
      }
    }
  });
  it('is won in the end by a slow child who only looks at the faces', () => {
    for (const { round } of all<LandRound>('land', 4)) {
      const scene = landScene(round);
      const late: Held[] = [];
      let ship = stepLander(scene, newLander(scene), { up: true });
      for (let i = 0; i < steps(150) && ship.phase !== 'arrived'; i++) {
        const far = padAt(scene, ship.time).x - ship.x;
        late.push({ up: ship.vy > 0 && moodOf(dangerOf(scene, ship)) !== 'smile', left: far < -5, right: far > 5 });
        // It takes a third of a second to do what one has seen.
        ship = stepLander(scene, ship, late[Math.max(0, i - steps(0.35))]);
      }
      expect(ship.phase, JSON.stringify(round)).toBe('arrived');
    }
  });
  it('hops when nobody brakes, stays in the picture and begins again higher up', () => {
    for (const place of ['moon', 'mars', 'earth'] as const) {
      const scene = landScene({ ...base, place });
      let ship = stepLander(scene, newLander(scene), { up: true });
      const [y, hop] = [span(), span()];
      for (let i = 0; i < steps(40); i++) {
        ship = stepLander(scene, ship, NOTHING);
        y.see(ship.y);
        if (ship.bumps === 1) hop.see(ship.y);
      }
      expect(y.range.min - SHIP.height).toBeGreaterThanOrEqual(0);
      expect(y.range.max).toBeLessThanOrEqual(scene.pad.y + 0.01);
      expect(ship.phase).toBe('flying');
      expect(ship.bumps).toBeGreaterThan(1);
      expect(scene.pad.y - hop.range.min, place).toBeGreaterThan(15);
    }
  });
  it('pulls as the real worlds do: the Earth six times as strongly as the Moon', () => {
    const speedAfter = (place: Place) => {
      const scene = landScene({ ...base, place });
      return stepLander(scene, { ...newLander(scene), phase: 'flying' }, NOTHING).vy;
    };
    expect(speedAfter('earth') / speedAfter('moon')).toBeCloseTo(9.81 / 1.62, 1);
    expect(REAL_PULL.earth / REAL_PULL.moon).toBeGreaterThan(5.9);
    expect(REAL_PULL.earth / REAL_PULL.moon).toBeLessThan(6.2);
    expect(REAL_PULL.mars / REAL_PULL.earth).toBeLessThan(0.5);
  });
  it('waits for the first touch', () => {
    const scene = landScene(base);
    const ship = newLander(scene);
    expect(stepLander(scene, ship, NOTHING)).toBe(ship);
  });
  it('gets harder: one button, then sideways, then another world with hills and a moving place', () => {
    const [one, two, three] = LEVELS.map((level) => plan('land', level, 3) as LandRound[]);
    expect(one.every(({ place, sideways }) => place === 'moon' && !sideways)).toBe(true);
    expect(two.every(({ sideways, pad }) => sideways && pad < one[0].pad)).toBe(true);
    expect(three.map(({ place }) => place)).toEqual(['mars', 'mars', 'earth', 'earth']);
    expect(three.map(({ moving }) => moving)).toEqual([false, true, false, true]);
  });
  it('keeps the landing place free and inside the picture, wherever it moves', () => {
    for (const { round } of all<LandRound>('land', 20)) {
      const { pad, ground } = landScene(round);
      const reach = pad.travel + pad.width / 2;
      expect(pad.x - reach).toBeGreaterThan(8);
      expect(pad.x + reach).toBeLessThan(112);
      for (const { x, y } of ground) if (Math.abs(x - pad.x) < reach + SHIP.feet) expect(y).toBeGreaterThan(pad.y);
    }
  });
});

describe('the planets', () => {
  it('leave a way for a good pilot at every level, and nobody arrives without steering', () => {
    for (const { round, level } of all<PlanetsRound>('planets', 10)) {
      const scene = planetsScene(round);
      expect(scene.planets).toHaveLength(level);
      const craft = newCraft(scene);
      const route = planRoute(scene, craft)!;
      expect(route, JSON.stringify(round)).not.toBeNull();
      expect(flyOn(scene, craft, (now) => routePilot(scene, now, route))).not.toBeNull();
      expect(flyOn(scene, craft, () => NOTHING)).toBeNull();
    }
  });
  it('never let the ship out of the picture, whatever somebody presses, and never keep it', () => {
    for (const { round } of all<PlanetsRound>('planets', 5)) {
      const scene = planetsScene(round);
      const rng = createRng(round.seed);
      let held: Held = { up: true };
      let craft = newCraft(scene);
      const [along, across] = [span(), span()];
      for (let i = 0; i < steps(40) && craft.phase !== 'arrived'; i++) {
        if (i % 50 === 0) held = rng.pick([{ up: true }, { down: true }, NOTHING]);
        craft = stepCraft(scene, craft, i === 0 ? { up: true } : held);
        along.see(craft.along);
        across.see(craft.across);
      }
      expect(Math.min(along.range.min, across.range.min)).toBeGreaterThanOrEqual(CRAFT);
      expect(along.range.max).toBeLessThanOrEqual(SPACE.along - CRAFT);
      expect(across.range.max).toBeLessThanOrEqual(SPACE.across - CRAFT);
    }
  });
  it('pull more when they are bigger and when they are nearer', () => {
    const planet = (radius: number) => [{ along: 50, across: 45, radius, look: 0 }];
    expect(pullAt(planet(12), 20, 45).a).toBeGreaterThan(pullAt(planet(8), 20, 45).a);
    expect(pullAt(planet(12), 30, 45).a).toBeCloseTo(pullAt(planet(12), 10, 45).a * 4, 5);
    expect(pullAt(planet(12), 50, 70).b).toBeLessThan(0);
  });
  it('stand apart from each other, from the edges and from the station', () => {
    for (const { round } of all<PlanetsRound>('planets', 20)) {
      const { planets, station } = planetsScene(round);
      planets.forEach((one, i) => {
        expect(one.across - one.radius).toBeGreaterThan(2 * CRAFT);
        expect(one.across + one.radius).toBeLessThan(SPACE.across - 2 * CRAFT);
        expect(one.along + one.radius).toBeLessThan(station.along - station.radius);
        for (const other of planets.slice(i + 1)) expect(Math.hypot(one.along - other.along, one.across - other.across)).toBeGreaterThan(one.radius + other.radius + 2 * CRAFT);
      });
    }
  });
  it('cope with what a teacher can choose: four planets', () => {
    const config = pilot.schema.parse({ mode: 'planets', levels: { 3: { planets: 4, rounds: 12 } } });
    const rounds = pilot.plan(config, { difficulty: 3, rng: createRng(4), rules: { rounds: null } } as never) as PlanetsRound[];
    for (const round of rounds) {
      const scene = planetsScene(round);
      expect(planRoute(scene, newCraft(scene))).not.toBeNull();
    }
  });
});

describe('the submarine', () => {
  const drive = (round: DiveRound, seconds: number, look: (sub: Submarine) => void = () => {}) => {
    const scene = seaScene(round);
    let sub = stepSubmarine(scene, newSubmarine(scene), { down: true });
    for (let i = 0; i < steps(seconds) && sub.phase !== 'arrived'; i++) {
      const { speed, ...held } = divePilot(scene, sub);
      // The propeller is changed with one press at a time.
      if (round.steering !== 'tanks' && i % 30 === 0 && speed !== sub.speed) sub = shift(sub, Math.sign(speed - sub.speed));
      sub = stepSubmarine(scene, sub, held);
      look(sub);
    }
    return { scene, sub };
  };
  it('finds everything and reaches the gate at every level without a hard bump', LONG, () => {
    for (const { round } of all<DiveRound>('submarine', 4)) {
      const [x, y] = [span(), span()];
      const { sub } = drive(round, 120, (now) => {
        x.see(now.x);
        y.see(now.y);
      });
      expect(x.range.min).toBeGreaterThanOrEqual(SUB.half);
      expect(y.range.min).toBeGreaterThanOrEqual(SEA.top);
      expect(y.range.max).toBeLessThan(SEA.deep);
      expect([sub.phase, isOpen(sub), sub.bumps], JSON.stringify(round)).toEqual(['arrived', true, 0]);
    }
  });
  it('is led to the gate after a cave also when the child only works the tanks', LONG, () => {
    const config = pilot.schema.parse({ mode: 'submarine', levels: { 3: { steering: 'tanks', cave: true, things: 5, rounds: 4 } } });
    for (const seed of seeds(12)) {
      for (const round of pilot.plan(config, { difficulty: 3, rng: createRng(seed), rules: { rounds: null } } as never) as DiveRound[]) {
        expect(drive(round, 90).sub.phase, JSON.stringify(round)).toBe('arrived');
      }
    }
  });
  it('can go back from the gate for everything that was missed', LONG, () => {
    for (const { round } of all<DiveRound>('submarine', 3)) {
      if (round.steering === 'tanks') continue;
      const scene = seaScene(round);
      let sub: Submarine = { ...newSubmarine(scene), phase: 'flying', x: scene.gate.x - 8, y: scene.gate.y };
      for (let i = 0; i < steps(240) && sub.phase !== 'arrived'; i++) {
        const { speed, ...held } = divePilot(scene, sub);
        if (i % 30 === 0 && speed !== sub.speed) sub = shift(sub, Math.sign(speed - sub.speed));
        sub = stepSubmarine(scene, sub, held);
      }
      expect(sub.phase, JSON.stringify(round)).toBe('arrived');
    }
  });
  it('is shown what lies out of sight: first what was missed, then the next thing, at last the gate', () => {
    const scene = seaScene({ mode: 'submarine', seed: 3, steering: 'propeller', quest: 'shells', things: 3, cave: false, fact: 0 });
    const start = newSubmarine(scene);
    const [one, two, three] = scene.things.map(({ x }) => x);
    const end = scene.length;
    expect(sightOf(scene, start, 0, one + 1)).toBeNull();
    expect(sightOf(scene, start, 0, one - 1)).toEqual({ goal: 0, side: 'right' });
    expect(sightOf(scene, start, one + 1, two + 1)).toEqual({ goal: 0, side: 'left' });
    expect(sightOf(scene, start, three + 1, end)).toEqual({ goal: 2, side: 'left' });
    const full = { ...start, taken: [true, true, true] };
    expect(sightOf(scene, full, 0, 80)).toEqual({ goal: -1, side: 'right' });
    expect(sightOf(scene, full, end - 80, end)).toBeNull();
    expect(sightOf(scene, { ...full, phase: 'arrived' }, 0, 80)).toBeNull();
  });
  it('sinks with water, rises with air and floats in between', () => {
    const scene = seaScene({ mode: 'submarine', seed: 3, steering: 'rudder', quest: 'shells', things: 3, cave: false, fact: 0 });
    const after = (held: Held, water = 0.5) => {
      let sub: Submarine = { ...newSubmarine(scene), phase: 'flying', water };
      for (let i = 0; i < steps(1); i++) sub = stepSubmarine(scene, sub, held);
      return sub;
    };
    expect(after({ down: true }).vy).toBeGreaterThan(0);
    expect(after({ up: true }).vy).toBeLessThan(0);
    expect(after(NOTHING).vy).toBe(0);
  });
  it('is turned by its rudder only while it moves, and has three speeds ahead and one back', () => {
    const scene = seaScene({ mode: 'submarine', seed: 3, steering: 'rudder', quest: 'shells', things: 3, cave: false, fact: 0 });
    const still = turnRudder({ ...newSubmarine(scene), phase: 'flying' });
    expect(still.rudder).toBe(-1);
    expect(stepSubmarine(scene, still, NOTHING).vy).toBeCloseTo(0, 5);
    expect(stepSubmarine(scene, { ...still, vx: 14 }, NOTHING).vy).toBeLessThan(0);
    expect(turnRudder(turnRudder(still)).rudder).toBe(0);
    let sub = still;
    for (let i = 0; i < 9; i++) sub = shift(sub, 1);
    expect(sub.speed).toBe(FASTEST);
    for (let i = 0; i < 9; i++) sub = shift(sub, -1);
    expect(sub.speed).toBe(-1);
  });
  it('stays out of the rock and off the ground, whatever somebody presses', () => {
    for (const { round } of all<DiveRound>('submarine', 4)) {
      const scene = seaScene(round);
      const rng = createRng(round.seed);
      let sub = newSubmarine(scene);
      let held: Held = { down: true };
      const [x, y, above, below] = [span(), span(), span(), span()];
      for (let i = 0; i < steps(50) && sub.phase !== 'arrived'; i++) {
        if (i % 80 === 0) {
          held = rng.pick([{ up: true }, { down: true }, NOTHING]);
          if (round.steering !== 'tanks') sub = shift(sub, rng.pick([1, 1, -1]));
        }
        sub = stepSubmarine(scene, sub, i === 0 ? { down: true } : held);
        x.see(sub.x);
        y.see(sub.y);
        // The middle of the submarine: water above and below it.
        above.see(sub.y - (scene.rock && sub.x > scene.rock[0].x && sub.x < scene.rock[scene.rock.length - 1].x ? heightAt(scene.rock, sub.x) : 0));
        below.see(heightAt(scene.ground, sub.x) - sub.y);
      }
      expect(x.range.min).toBeGreaterThanOrEqual(SUB.half - 0.01);
      expect(x.range.max).toBeLessThanOrEqual(scene.gate.x);
      expect(y.range.min).toBeGreaterThan(SEA.top);
      expect(above.range.min).toBeGreaterThan(SUB.radius - 0.1);
      expect(below.range.min).toBeGreaterThan(SUB.radius - 0.1);
    }
  });
  it('has room in every cave and puts everything where it can be reached', () => {
    for (const { round } of all<DiveRound>('submarine', 25)) {
      const scene = seaScene(round);
      const free = span();
      for (let x = 10; x < scene.length - 10; x += 2) free.see(roomAt(scene, x).bottom - roomAt(scene, x).top);
      expect(free.range.min, JSON.stringify(round)).toBeGreaterThan(2);
      const isWhale = round.quest === 'whale';
      expect(scene.things).toHaveLength(isWhale ? 3 : round.things);
      for (const { x, y } of scene.things) {
        const { top, bottom } = roomAt(scene, x);
        expect(y).toBeGreaterThan(top - 6);
        expect(y).toBeLessThan(bottom + 6);
      }
      expect(scene.gate.y).toBeLessThan(roomAt(scene, scene.gate.x - 7).bottom);
    }
  });
});

describe('the sentence of the friend', () => {
  const said = (mode: Mode, level: Difficulty, round?: PilotRound) => pilot.instructions(pilot.schema.parse({ mode }), level, round).en;
  it('names what there is to do in this level and in this round', () => {
    expect(said('land', 1)).not.toBe(said('land', 2));
    const [shells, whale] = plan('submarine', 1, 1) as DiveRound[];
    expect([shells.quest, whale.quest]).toEqual(['shells', 'whale']);
    expect(said('submarine', 1, whale)).toContain('whale');
    expect(said('submarine', 1, shells)).toBe(said('submarine', 1));
  });
});

describe('the machine', () => {
  it('leaves a window that is big enough on every stage', () => {
    for (const [width, height, side] of [[340, 380, 'below'], [560, 250, 'beside'], [1060, 650, 'beside'], [740, 660, 'below'], [1500, 900, 'beside']] as const) {
      const now = planConsole(width, height);
      expect(now.side).toBe(side);
      expect(now.unit).toBeGreaterThanOrEqual(64);
      const beside = 2 * now.unit + 1.42 * now.unit + 5 * now.frame;
      if (side === 'beside') expect(width - beside).toBeGreaterThan(width * 0.52);
    }
  });
  it('has a true sentence for every round, and none twice before all were told', () => {
    for (const mode of ['land', 'planets', 'submarine'] as const) {
      for (const level of LEVELS) {
        const ids = plan(mode, level, 9).map((round) => factOf(round).id);
        expect(new Set(ids).size).toBe(ids.length);
      }
      expect(plan(mode, 3, 9, 20)).toHaveLength(20);
    }
  });
});
