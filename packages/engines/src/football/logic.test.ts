// Nobody ever sees a shot that cannot be scored, and no ball gets lost.
import { createRng, EMPTY_CATALOG, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { aimOfDrag, aimOfTap, firstAim, snap, turnAim, wayOfDrag } from './aiming.ts';
import { arrange } from './arrange.ts';
import { football, type FootballRound } from './logic.ts';
import { BALL, GOALS, KEEPER, SHAPES, type Pitch, type ShapeName } from './pitch.ts';
import { HARDEST, kick, PAUSE, rangeOf, speedFor, step, worldOf, type World } from './physics.ts';
import { STEP } from '@zero1/engine-sdk/shared/loop.ts';
import { placeIn, toPitch, toScreen } from './place.ts';
import { PATCHES, rollBy, seen } from './rolling.ts';
import { goodShot, play, wayOf } from './shots.ts';

const LEVELS: Difficulty[] = [1, 2, 3];
const NAMES = Object.keys(SHAPES) as ShapeName[];
const context = (difficulty: Difficulty, seed: number, rounds: number | null = null): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined,
  rules: { rounds, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
});
const plan = (difficulty: Difficulty, seed: number, config: object = {}) => football.plan(football.schema.parse(config), context(difficulty, seed));
/** Every kind of pitch that children meet: all levels, all rounds of a game, alone and for two, on every screen. */
function* pitches(seeds: number[]): Generator<{ round: FootballRound; shape: ShapeName; level: Difficulty; name: string } & ReturnType<typeof arrange>> {
  for (const seed of seeds) for (const level of LEVELS) for (const keeper of ['friend', 'child']) for (const [i, round] of plan(level, seed, { keeper }).entries()) {
    const shape = NAMES[(seed + i) % NAMES.length];
    yield { round, shape, level, name: `${shape}, level ${level}, ${keeper}, seed ${seed}, round ${i}`, ...arrange(round, shape) };
  }
}
const ALL = [...pitches([1, 2, 3])];

describe('the sentence of the friend', () => {
  it('speaks of the side only in rounds in which the way is blocked', () => {
    const config = football.schema.parse({});
    const sentences = plan(3, 1).map((round) => football.instructions(config, 3, round).en!.includes('side'));
    expect(sentences).toEqual([false, true, false, true, false]);
  });
  it('and there is such a round even when a teacher wishes for a single shot', () => {
    expect(plan(3, 1, { levels: { 3: { rounds: 1 } } }).map(({ board }) => board)).toEqual([true]);
  });
});

describe('every shot', () => {
  it('can be scored in the way that help shows, wherever the keeper is on his walk', () => {
    for (const { pitch, good, level, name } of ALL) {
      for (const walked of pitch.keeper.way === 'walks' ? [0, 0.4, 0.9, 1.7, 2.6, 3.1, 4.4] : [0]) {
        expect(play(pitch, good, { clean: true }, worldOf(pitch, walked)).end, `${name}, after ${walked} s`).toBe('goal');
      }
      // A small hand is allowed to miss a little.
      for (const off of [-1, 1]) expect(play(pitch, { ...good, angle: good.angle + off * (level === 3 ? 0.9 : 1.9) }).end, name).toBe('goal');
    }
  });
  it('at the first level goes in with every strength, straight ahead or nearly', () => {
    for (const { pitch, level, round, name } of ALL) {
      if (level !== 1 || round.keeper !== 'watches') continue;
      const ways = [0, 0.3, 0.6, 1].map((power) => play(pitch, { ...arrange(round, 'tall').good, angle: goodShot(pitch)!.angle, speed: pitch.softest + (HARDEST - pitch.softest) * power }).end);
      expect(ways, name).toEqual(['goal', 'goal', 'goal', 'goal']);
    }
  });
  it('needs a board exactly when it should', () => {
    for (const { pitch, good, round, name } of ALL) {
      if (round.board) expect(goodShot(pitch, { boards: 1 }), name).toBeNull();
      expect(good.boards > 0, name).toBe(round.board);
    }
  });
  it('works with everything that teachers can set', () => {
    for (const goal of ['big', 'medium', 'small'] as const) for (const keeper of ['watches', 'walks', 'reacts', 'child'] as const) for (const [i, shape] of NAMES.entries()) {
      for (const board of [false, true]) {
        const toys = i * 2;
        const { pitch, good } = arrange({ seed: 11 + i, hard: i / 2, goal, keeper, toys, board }, shape);
        expect(play(pitch, good, { clean: true }).end, `${goal} ${keeper} ${toys} ${board} ${shape}`).toBe('goal');
      }
    }
  });
  it('lets the dotted line end at a keeper only when he stands still', () => {
    const { pitch } = arrange(plan(2, 1)[0], 'tall');
    const bare: Pitch = { ...pitch, things: [], ball: { ...pitch.ball, x: pitch.goal.x } };
    const last = (way: 'walks' | 'watches') => wayOf({ ...bare, keeper: { ...bare.keeper, way, home: bare.goal.x } }, { angle: 0, speed: 12 }, Infinity).at(-1)!.y;
    expect(last('walks')).toBeLessThan(0);
    expect(last('watches')).toBeGreaterThan(KEEPER.y);
  });
  it('looks the same again for the same round', () => {
    const [round] = plan(3, 5);
    expect(arrange(round, 'wide')).toEqual(arrange(round, 'wide'));
  });
  it('leaves room between the toys, the ball, the boards and the goal', () => {
    for (const { pitch: { things, ball, width, depth, goal }, round, name } of ALL) {
      expect(ball.x > 1 && ball.x < width - 1 && ball.y < depth - 1.8, name).toBe(true);
      expect(goal.width).toBe(GOALS[round.goal]);
      if (!round.board) expect(things.length, name).toBeLessThanOrEqual(round.toys);
      for (const thing of things) {
        expect(thing.y > KEEPER.y + KEEPER.r + thing.r && thing.x >= thing.r && thing.x <= width - thing.r, name).toBe(true);
        expect(Math.hypot(thing.x - ball.x, thing.y - ball.y), name).toBeGreaterThan(thing.r + BALL);
      }
    }
  });
});

describe('the ball', () => {
  const inside = ({ width, depth, goal }: Pitch, { x, y, phase }: World) =>
    phase === 'net' ? Math.abs(x - goal.x) <= goal.width / 2 && y < 0 : x > 0 && x < width && y > -BALL && y < depth;
  it('never leaves the pitch, never gets stuck, and always comes home', () => {
    for (const { pitch, name } of ALL.filter((_, i) => i % 3 === 0)) {
      const rng = createRng(9);
      for (let i = 0; i < 25; i++) {
        const aim = { angle: rng.next() * 360 - 180, speed: rng.next() * HARDEST };
        let world = kick(pitch, worldOf(pitch, i), aim);
        let seconds = 0;
        while (world.phase !== 'ready' && world.event?.kind !== 'over') {
          world = step(pitch, world);
          seconds += STEP;
          if (!inside(pitch, world) || !Number.isFinite(world.x)) throw new Error(`${name}: ${JSON.stringify({ aim, world })}`);
          if (seconds > 8) throw new Error(`${name}: never ends with ${JSON.stringify(aim)}`);
        }
        if (world.phase === 'ready') expect([world.x, world.y]).toEqual([pitch.ball.x, pitch.ball.y]);
      }
    }
  });
  it('rolls the same way however the steps are cut into pictures', () => {
    const { pitch, good } = arrange(plan(3, 2)[1], 'wide');
    // A step knows nothing of clocks: a slow and a fast computer take the same ones.
    const run = () => {
      let world = kick(pitch, worldOf(pitch), good);
      const before = JSON.stringify(world);
      const ways = [world.x];
      step(pitch, world);
      expect(JSON.stringify(world)).toBe(before);
      while (world.phase === 'rolling') ways.push((world = step(pitch, world)).x);
      return ways;
    };
    expect(run()).toEqual(run());
  });
  it('rolls as far as it should, and stops', () => {
    for (const range of [2, 5, 9]) expect(rangeOf(speedFor(range))).toBeCloseTo(range, 2);
    const open: Pitch = { ...arrange(plan(1, 1)[0], 'tall').pitch, width: 60, depth: 60, ball: { x: 30, y: 30 }, goal: { x: 30, width: 5 } };
    const end = play(open, { angle: 90, speed: speedFor(8) }).world;
    expect(end.phase).toBe('out');
    expect(end.x).toBeGreaterThan(37.7);
    expect(end.x).toBeLessThan(38.1);
  });
  it('is thrown back by a friend, but kept by a child in a game for two', () => {
    for (const keeper of ['friend', 'child']) {
      const { pitch } = arrange(plan(2, 3, { keeper })[0], 'tall');
      const bare = { ...pitch, things: [], ball: { ...pitch.ball, x: pitch.keeper.home }, keeper: { ...pitch.keeper, reach: 0 } };
      let world = kick(bare, worldOf(bare), { angle: 0, speed: 12 });
      const seen: string[] = [];
      for (let i = 0; i < (PAUSE.caught + PAUSE.home + 2) / STEP; i++) {
        world = step(bare, world);
        if (world.event) seen.push(world.event.kind);
      }
      expect(seen).toEqual(keeper === 'child' ? ['caught', 'over'] : ['caught', 'ready']);
    }
  });
});

describe('the keeper', () => {
  it('walks to and fro, but in calm mode only while the ball rolls', () => {
    const { pitch } = arrange(plan(2, 1)[0], 'tall');
    const later = (waits: boolean) => {
      let world = worldOf(pitch);
      for (let i = 0; i < 60; i++) world = step(pitch, world, waits);
      return world.keeper;
    };
    expect(later(false)).not.toBeCloseTo(pitch.keeper.home, 1);
    expect(later(true)).toBe(pitch.keeper.home);
  });
  it('goes where the second child wants him, never out of his goal, and not at once', () => {
    const { pitch } = arrange(plan(1, 1, { keeper: 'child' })[0], 'tall');
    let world: World = { ...worldOf(pitch), wish: 99 };
    world = step(pitch, world);
    expect(world.keeper - pitch.keeper.home).toBeCloseTo(pitch.keeper.pace * STEP, 6);
    for (let i = 0; i < 400; i++) world = step(pitch, world);
    expect(world.keeper).toBeCloseTo(pitch.goal.x + pitch.keeper.reach, 6);
    expect(world.keeper).toBeLessThan(pitch.goal.x + pitch.goal.width / 2);
  });
});

describe('aiming', () => {
  const { pitch, good } = arrange(plan(2, 1)[0], 'tall');
  it('pulls back like a slingshot, or pushes towards the goal', () => {
    const [down, up] = [{ x: 0.5, y: 1.5 }, { x: 0.5, y: -1.5 }];
    expect([wayOfDrag(down), wayOfDrag(up), wayOfDrag({ x: 2, y: 0.1 })]).toEqual(['pull', 'swipe', 'pull']);
    expect(aimOfDrag(pitch, down, 'pull').angle).toBeCloseTo(-18.4, 1);
    expect(aimOfDrag(pitch, up, 'swipe').angle).toBeCloseTo(18.4, 1);
    const speeds = [0.4, 1, 2, 5].map((y) => aimOfDrag(pitch, { x: 0, y }, 'pull').speed);
    expect(speeds).toEqual([...speeds].sort((a, b) => a - b));
    expect(speeds.at(-1)).toBe(HARDEST);
    // Never backwards by accident, whatever the finger does later.
    expect(Math.abs(aimOfDrag(pitch, up, 'pull').angle)).toBeLessThan(90);
  });
  it('sends the ball where somebody taps, further away means harder', () => {
    const bare: Pitch = { ...pitch, things: [] };
    for (const spot of [{ x: 1, y: 5 }, { x: 6.5, y: 3 }]) {
      const near = wayOf(bare, aimOfTap(bare, spot), Infinity, 0.1).some(({ x, y }) => Math.hypot(x - spot.x, y - spot.y) < 0.2);
      expect(near).toBe(true);
    }
    expect(aimOfTap(bare, { x: 4, y: 1 }).speed).toBeGreaterThan(aimOfTap(bare, { x: 4, y: 5 }).speed);
  });
  it('turns with keys, and is drawn to a good shot when help was asked for', () => {
    const start = firstAim(pitch);
    expect(turnAim(pitch, start, -3, 0).angle).toBe(start.angle - 3);
    expect(turnAim(pitch, start, 0, 20).speed).toBe(HARDEST);
    expect(snap(pitch, { angle: good.angle + 6, speed: good.speed }, good, 10)).toEqual({ angle: good.angle, speed: good.speed });
    expect(snap(pitch, { angle: good.angle + 30, speed: good.speed }, good, 10).angle).toBe(good.angle + 30);
  });
});

describe('what is seen', () => {
  it('fits every stage', () => {
    for (const [width, height] of [[340, 380], [360, 420], [560, 250], [390, 560], [700, 330], [1000, 650], [1500, 900], [300, 900]]) {
      const place = placeIn({ width, height });
      const { width: across, depth } = SHAPES[place.shape];
      const [start, end] = [toScreen(place, { x: 0, y: 0 }), toScreen(place, { x: across, y: depth })];
      // A screen that is turned after a goal keeps its pitch, only smaller.
      for (const shape of NAMES) expect(toScreen(placeIn({ width, height }, [shape]), { x: 0, y: SHAPES[shape].depth }).y).toBeLessThan(height);
      expect(start.x > 0 && end.x < width && end.y < height && start.y > 2 * place.unit, `${width}x${height}`).toBe(true);
      // Fingers have to hit things.
      expect(place.unit, `${width}x${height}`).toBeGreaterThan(31);
      const spot = toPitch(place, toScreen(place, { x: 3.2, y: 4.1 }));
      expect([spot.x, spot.y].map((value) => Math.round(value * 1e6) / 1e6)).toEqual([3.2, 4.1]);
    }
  });
  it('a ball that rolls has twelve patches, half of them behind, and they come back after one turn', () => {
    expect(PATCHES).toHaveLength(12);
    const round = Array.from({ length: 100 }).reduce<typeof PATCHES>((patches) => rollBy(patches, 0, (-2 * Math.PI * BALL) / 100, BALL), PATCHES);
    round.forEach((patch, i) => patch.forEach((value, axis) => expect(value).toBeCloseTo(PATCHES[i][axis], 6)));
    // What lies on top goes away from us when the ball does.
    const [[, y, z]] = rollBy([[0, 0, 1]], 0, -0.1, BALL);
    expect(y).toBeLessThan(0);
    expect(z).toBeLessThan(1);
    expect(seen([0, 0, 1], 0.9).front).toBeGreaterThan(0.8);
  });
});
