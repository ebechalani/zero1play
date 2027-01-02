import { createRng, EMPTY_CATALOG, type Difficulty, type PlanContext } from '@zero1/core';
import { phraseProblems } from '@zero1/i18n';
import games from '@zero1/content/activities/games/balance.ts';
import { describe, expect, it } from 'vitest';
import { distance, HOLE, nearest, placeOf, placesOf, readBoard, WALL, BALL, wayTo, type Board, type Point } from './board.ts';
import { NUMBER_BOARDS, ROLL_BOARDS } from './boards.ts';
import { planBoard, seen, seenWay, wayOnBoard, type View } from './layout.ts';
import { balance, BOARDS_OF_A_KIND, COUNTINGS, ROOM, rowOf, WITH_BRIDGE, WITH_GATE } from './logic.ts';
import { fly } from './pilot.ts';
import { S } from './strings.ts';
import { downIn, leanOf } from './tilt.ts';
import { advance, bridgeOn, newWorld, PACES, wayOn, type Play } from './world.ts';

const LEVELS = [1, 2, 3] as const;
const rolls = ROLL_BOARDS.map((lines, index) => ({ index, lines, board: readBoard(lines) }));
const counts = NUMBER_BOARDS.map((lines, index) => ({ index, lines, board: readBoard(lines) }));
const every = [...rolls, ...counts];
const levelOf = (index: number, of: readonly unknown[]) => (Math.floor((index * 3) / of.length) + 1) as Difficulty;
const playOn = (board: Board, more: Partial<Play> = {}): Play => ({ board, pace: PACES.normal, spots: [], still: false, ...more });
const context = (difficulty: Difficulty, seed: number, rules: Partial<PlanContext['rules']> = {}): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined,
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
});
const seeds = Array.from({ length: 60 }, (_, i) => i + 1);

describe('the boards', () => {
  it('are drawn correctly: eight for every level, straight edges, one start, one flag', () => {
    expect(rolls).toHaveLength(3 * BOARDS_OF_A_KIND);
    expect(new Set(ROLL_BOARDS.map((lines) => lines.join('\n'))).size).toBe(rolls.length);
    for (const { lines } of every) {
      expect(lines.length % 2).toBe(1);
      expect(new Set(lines.map((line) => line.length)).size, lines.join('\n')).toBe(1);
      const text = lines.join('');
      for (const sign of 'SF') expect(text.split(sign)).toHaveLength(2);
      lines.forEach((line, y) =>
        [...line].forEach((sign, x) => {
          const [isColumn, isRow] = [x % 2 === 0, y % 2 === 0];
          const allowed = isColumn && isRow ? '.SFfs*o~<>^v' : isRow ? ' |Go' : isColumn ? ' -Go' : ' o';
          expect(allowed, `"${sign}" in line ${y} of\n${lines.join('\n')}`).toContain(sign);
        }),
      );
      // A gate always has something that opens it.
      if (text.includes('G')) expect(text).toMatch(/[s*]/);
    }
  });
  it('level 1 has wide ways, one hole at the most, and never one on the shortest way', () => {
    for (const { board, index } of rolls.filter(({ index }) => levelOf(index, rolls) === 1)) {
      expect(board.holes.length).toBeLessThanOrEqual(1);
      expect([...board.waters, ...board.slopes]).toEqual([]);
      const without = wayTo({ ...board, holes: [] }, board.start, board.goal, { isGateOpen: true })!;
      for (const [i, to] of without.slice(1).entries()) for (const hole of board.holes) expect(distance(nearest({ from: without[i]!, to }, hole), hole), `board ${index}`).toBeGreaterThan(0.8);
    }
  });
  it('level 2 has holes, and level 3 a gate, a slope or a bridge on every board', () => {
    for (const { board, index } of rolls) {
      if (levelOf(index, rolls) === 2) expect(board.holes.length).toBeGreaterThanOrEqual(2);
      if (levelOf(index, rolls) === 3) expect(board.waters.length + board.slopes.length + Number(board.gate !== null)).toBeGreaterThan(0);
    }
  });
  it('keep holes away from the start, from flags, numbers and the opener', () => {
    for (const { board, lines } of every) {
      for (const hole of board.holes) {
        for (const point of [board.start, board.goal, ...board.flags, ...board.spots, ...(board.opener ? [board.opener] : [])]) expect(distance(hole, point), lines.join('\n')).toBeGreaterThan(0.7);
      }
    }
  });
  it('leave every number beside the way, so any order can be rolled', () => {
    expect(counts.map(({ board }) => board.spots.length)).toEqual(ROOM);
    for (const { board, lines } of counts) {
      for (const from of [board.start, ...board.spots]) {
        for (const to of board.spots) {
          const avoid = board.spots.filter((spot) => spot !== from);
          expect(wayTo(board, from, to, { isGateOpen: false, avoid }), lines.join('\n')).not.toBeNull();
        }
        // The flag waits behind the gate until all numbers were found.
        expect(wayTo(board, from, board.goal, { isGateOpen: false })).toBeNull();
        expect(wayTo(board, from, board.goal, { isGateOpen: true })).not.toBeNull();
      }
    }
  });
});

describe('a good player', () => {
  it.each(LEVELS)('brings the ball to the flag on every board of level %i, also when the bridges lie still', (level) => {
    for (const { board, index } of rolls.filter(({ index }) => levelOf(index, rolls) === level)) {
      for (const pace of level === 3 ? ['normal'] as const : ['calm', 'lively'] as const) {
        for (const still of board.waters.length > 0 ? [false, true] : [false]) {
          const { world, news } = fly(playOn(board, { pace: PACES[pace], still }));
          expect([world.phase, world.falls], `board ${index}, ${pace}`).toEqual(['done', 0]);
          expect(news.filter(({ type }) => type === 'arrive' || type === 'done')).toHaveLength(2);
          expect(world.time).toBeLessThan(40);
        }
      }
    }
  }, 60_000);
  it('rolls over all numbers in their order, and over no wrong one', () => {
    for (const { board, index } of counts) {
      const spots = createRng(index + 5).sample(board.spots.map((_, i) => i), board.spots.length);
      const { world, news } = fly(playOn(board, { spots }));
      expect([world.phase, world.falls, world.found], `board ${index}`).toEqual(['done', 0, spots.length]);
      expect(news.flatMap((entry) => (entry.type === 'number' ? entry.spot : []))).toEqual(spots);
      expect(news.some(({ type }) => type === 'wrong')).toBe(false);
    }
  }, 60_000);
});

describe('the ball', () => {
  /** Somebody who pushes as hard as possible, in all directions. */
  const shake = (play: Play, seed: number, steps: number, check: (from: Point, to: Point, isGateOpen: boolean) => void) => {
    const rng = createRng(seed);
    let world = newWorld(play);
    let want = { x: 1, y: 0 };
    for (let i = 0; i < steps; i++) {
      if (i % 40 === 0) {
        const angle = rng.next() * 2 * Math.PI;
        want = { x: 3 * Math.cos(angle), y: 3 * Math.sin(angle) };
      }
      const before = world;
      world = advance(world, play, want);
      if (before.phase === 'roll' && world.phase === 'roll') check(before.ball, world.ball, before.isGateOpen);
    }
    return world;
  };
  it('never slips through a wall, a closed gate or the frame', () => {
    for (const { board, index } of every) {
      const play = playOn({ ...board, holes: [], waters: [] }, { pace: { pull: 60, drag: 0.1, rest: 0.1 }, spots: board.spots.map((_, i) => i) });
      shake(play, index + 1, 6000, (_, ball, isGateOpen) => {
        for (const wall of board.gate && !isGateOpen ? [...board.walls, board.gate] : board.walls) expect(distance(nearest(wall, ball), ball)).toBeGreaterThan(BALL + WALL - 0.02);
        expect(ball.x).toBeGreaterThan(BALL - 0.001);
        expect(ball.x).toBeLessThan(board.cols - BALL + 0.001);
        expect(ball.y).toBeGreaterThan(BALL - 0.001);
        expect(ball.y).toBeLessThan(board.rows - BALL + 0.001);
      });
    }
  }, 60_000);
  it('falls into a hole and comes back to the last flag it passed', () => {
    const board = readBoard(['S . f . o', '         ', '. . . . F']);
    const play = playOn(board);
    let world = newWorld(play);
    const news: string[] = [];
    for (let i = 0; i < 1200 && !news.includes('back'); i++) {
      world = advance(world, play, { x: 1, y: 0 });
      news.push(...world.news.map(({ type }) => type).filter((type) => type !== 'bump'));
    }
    expect(news).toEqual(['flag', 'fall', 'back']);
    expect(world.ball).toEqual(board.flags[0]);
    expect([world.falls, world.phase]).toEqual([1, 'rise']);
    // It laughs, then it can be rolled again.
    for (let i = 0; i < 120; i++) world = advance(world, play, null);
    expect(world.phase).toBe('roll');
    expect(distance(world.ball, board.flags[0]!)).toBeLessThan(0.01);
  });
  it('lies still on a level board, and comes to rest when nobody steers', () => {
    const play = playOn(rolls[0]!.board, { pace: PACES.calm });
    let world = newWorld(play);
    for (let i = 0; i < 100; i++) world = advance(world, play, null);
    expect(world.ball).toEqual(play.board.start);
    for (let i = 0; i < 60; i++) world = advance(world, play, { x: 1, y: 0 });
    const { x } = world.ball;
    for (let i = 0; i < 400; i++) world = advance(world, play, null);
    expect(world.ball.x - x).toBeLessThan(1);
    expect(Math.hypot(world.speed.x, world.speed.y)).toBeLessThan(0.01);
  });
  it('falls into the water, but not from the bridge, which also carries it', () => {
    const board = readBoard(['. ~ .', '     ', 'S ~ F', '     ', '. ~ .']);
    const wet = advance({ ...newWorld(playOn(board)), ball: { x: 1.5, y: 2.5 } }, playOn(board), null);
    expect(wet.news).toEqual([{ type: 'splash' }]);
    let world = { ...newWorld(playOn(board)), ball: { x: 1.5, y: 0.5 } };
    const places = new Set<number>();
    for (let i = 0; i < 120 * 12; i++) {
      world = advance(world, playOn(board), null);
      places.add(placeOf(board, world.ball).y);
      expect(distance(world.ball, bridgeOn(board.waters[0]!, world.time, false).at)).toBeLessThan(0.58);
    }
    expect(places.size).toBe(3);
  });
  it('shakes a wrong number once, and the gate opens after the last right one', () => {
    const board = readBoard(['S * . *GF']);
    const play = playOn(board, { spots: [1, 0] });
    let world = newWorld(play);
    const news: string[] = [];
    const push = (x: number, steps: number) => {
      for (let i = 0; i < steps; i++) {
        world = advance(world, play, { x, y: 0 });
        news.push(...world.news.map(({ type }) => type).filter((type) => type !== 'bump' && type !== 'shut'));
      }
    };
    push(0.4, 500);
    expect(news).toEqual(['wrong', 'number']);
    expect(world.isGateOpen).toBe(false);
    push(-0.4, 400);
    push(0.4, 900);
    expect(news).toEqual(['wrong', 'number', 'number', 'open', 'arrive', 'done']);
  });
  it('hears a knock at the closed gate, and no more when it is open', () => {
    const board = readBoard(['s S . .GF']);
    const play = playOn(board);
    const roll = (isGateOpen: boolean) => {
      let world = { ...newWorld(play), isGateOpen };
      const news: string[] = [];
      for (let i = 0; i < 300; i++) {
        world = advance(world, play, { x: 1, y: 0 });
        news.push(...world.news.map(({ type }) => type));
      }
      return news;
    };
    expect(roll(false)).toContain('shut');
    expect(roll(false)).not.toContain('arrive');
    expect(roll(true)).toContain('arrive');
    expect(roll(true)).not.toContain('shut');
  });
  it('finds a way on from the edge of a hole, and while the ball is falling', () => {
    const play = playOn(rolls[8]!.board);
    for (const ball of [{ x: 1.15, y: 1.5 }, { x: 1.5, y: 1.85 }]) expect(wayOn({ ...newWorld(play), ball }, play).at(-1)).toEqual(play.board.goal);
    expect(wayOn({ ...newWorld(play), ball: { x: 1.5, y: 1.5 }, phase: 'sink' }, play)[0]).toEqual(play.board.start);
  });
  it('shows a way from everywhere: past the opener while the gate is closed', () => {
    for (const { board, index } of rolls) {
      const play = playOn(board);
      const way = wayOn(newWorld(play), play);
      expect(way[0], `board ${index}`).toEqual(board.start);
      expect([board.goal, board.opener]).toContainEqual(way.at(-1));
      const wet = board.waters.flatMap(placesOf);
      for (const place of way) for (const hole of board.holes) expect(distance(place, hole), `board ${index}`).toBeGreaterThan(HOLE);
      expect(way.filter((place) => wet.some((entry) => distance(entry, place) === 0)).length).toBeLessThanOrEqual(1);
    }
  });
});

describe('the view', () => {
  const views: View[] = [false, true].flatMap((mirrored) => [false, true].map((turned) => ({ cols: 7, rows: 4, mirrored, turned })));
  it('turns points and directions in the same way, and back again', () => {
    for (const view of views) {
      const [from, way] = [{ x: 2, y: 1 }, { x: 1, y: 2 }];
      const [a, b] = [seen(view, from), seen(view, { x: from.x + way.x, y: from.y + way.y })];
      const shown = seenWay(view, way);
      expect([b.x - a.x, b.y - a.y]).toEqual([shown.x, shown.y]);
      const back = wayOnBoard(view, shown);
      expect([back.x, back.y]).toEqual([way.x, way.y]);
      expect(Math.min(a.x, a.y)).toBeGreaterThanOrEqual(0);
    }
  });
  it('fits every stage: board, joystick, button and the row of numbers', () => {
    for (const [width, height] of [[340, 380], [340, 560], [560, 250], [600, 300], [760, 620], [1000, 600], [1500, 900]] as const) {
      for (const beads of [0, 4, 10]) {
        for (const [cols, rows] of [[5, 3], [6, 4], [7, 5], [8, 5]] as const) {
          for (const scale of [1, 1.6]) {
            const plan = planBoard({ width, height, cols, rows, beads, hasButton: true, scale });
            const [across, down] = plan.turned ? [rows, cols] : [cols, rows];
            const [w, h] = [(across + 1) * plan.cell, (down + 1) * plan.cell];
            const about = `${width}x${height} ${cols}x${rows} beads ${beads}`;
            // A phone on its side is the smallest place of all.
            expect(plan.cell, about).toBeGreaterThan(29);
            expect(plan.stick, about).toBeGreaterThanOrEqual(96);
            if (beads > 0) expect(plan.bead, about).toBeGreaterThan(height < 300 ? 17 : 24);
            if (plan.isBeside) {
              const lines = beads > 0 ? Math.ceil(beads / plan.perLine) : 0;
              expect(w + Math.max(plan.stick, plan.perLine * plan.bead), about).toBeLessThanOrEqual(width);
              expect(plan.stick + lines * (plan.bead + 4), about).toBeLessThanOrEqual(height - 76);
            }
            else expect(h + plan.stick + plan.bead, about).toBeLessThanOrEqual(height);
          }
        }
      }
    }
  });
});

describe('a tablet that is tilted itself', () => {
  const lean = (zero: [number, number], now: [number, number], angle = 0) => leanOf(downIn(...zero), downIn(...now), angle);
  it('measures from the position in which it was switched on, flat or upright', () => {
    for (const beta of [0, 40, 80]) {
      expect(lean([beta, 0], [beta, 0])).toEqual({ x: 0, y: 0 });
      // The upper edge goes away: the ball rolls up.
      const away = lean([beta, 0], [beta - 10, 0]);
      expect(away.y).toBeCloseTo(-Math.sin((10 * Math.PI) / 180) / Math.sin((20 * Math.PI) / 180), 5);
      expect(away.x).toBeCloseTo(0, 5);
    }
    expect(lean([0, 0], [0, 10]).x).toBeGreaterThan(0.4);
    expect(lean([30, 0], [30, -10]).x).toBeLessThan(-0.4);
    expect(Math.hypot(...Object.values(lean([0, 0], [50, 40])))).toBeCloseTo(1);
  });
  it('follows the screen when that is turned', () => {
    // The device lies on its left side: its right edge is the upper edge of the picture.
    expect(lean([0, 0], [0, 10], 90).y).toBeLessThan(-0.4);
    expect(lean([0, 0], [10, 0], 90).x).toBeGreaterThan(0.4);
    expect(lean([0, 0], [0, 10], 270).y).toBeGreaterThan(0.4);
    expect(lean([0, 0], [0, 10], 180).x).toBeLessThan(-0.4);
  });
});

describe('the rounds', () => {
  const config = (more = {}) => balance.schema.parse(more);
  it('climb from easy to hard, each on another board', () => {
    for (const level of LEVELS) {
      for (const seed of seeds) {
        const boards = balance.plan(config(), context(level, seed)).map(({ board }) => board);
        expect(boards).toEqual([...new Set(boards)].sort((a, b) => a - b));
        for (const board of boards) expect(levelOf(board, ROLL_BOARDS)).toBe(level);
      }
      const many = balance.plan(config(), context(level, 3, { rounds: 20 })).map(({ board }) => board);
      expect(new Set(many.slice(0, 8)).size).toBe(8);
      expect(many).toHaveLength(20);
    }
  });
  it('count in the way that was chosen, with a place for every number', () => {
    expect(rowOf('on', 3, 3)).toEqual([4, 5, 6]);
    expect(rowOf('two', 4, 0)).toEqual([2, 4, 6, 8]);
    expect(rowOf('back', 4, 0)).toEqual([4, 3, 2, 1]);
    expect(rowOf('ten', 10, 0).at(-1)).toBe(100);
    for (const counting of COUNTINGS) {
      for (const level of LEVELS) {
        for (const count of [3, 6, 10]) {
          const levels = Object.fromEntries(LEVELS.map((n) => [n, { counting: [counting], count }]));
          for (const seed of seeds.slice(0, 15)) {
            const rounds = balance.plan(config({ mode: 'numbers', levels }), context(level, seed, { rounds: 20 }));
            for (const { board, row, spots } of rounds) {
              expect(new Set(row).size).toBe(row.length);
              expect(Math.max(...row)).toBeLessThanOrEqual(100);
              expect(Math.min(...row)).toBeGreaterThan(0);
              expect(new Set(spots).size).toBe(row.length);
              expect(Math.max(...spots)).toBeLessThan(ROOM[board]!);
            }
            expect(rounds.at(-1)!.row).toHaveLength(count);
          }
        }
      }
    }
  });
  it('level 1 goes on counting from round to round, up to ten', () => {
    const rounds = balance.plan(config({ mode: 'numbers' }), context(1, 4));
    expect(rounds.flatMap(({ row }) => row)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
  it('are another game in every activity and on every level, and keep the promise of the title', () => {
    const levelsOf = (id: string) => {
      const { levels } = config({ ...games.find((game) => game.id === id)!.preset });
      return LEVELS.map((level) => `${levels[level].boards} ${levels[level].pace}`);
    };
    const [garden, holes] = [levelsOf('the-tilting-garden'), levelsOf('mind-the-holes')];
    expect(new Set([...garden, ...holes]).size).toBe(6);
    for (const kind of holes) expect(kind).not.toMatch(/^wide/);
    for (const { board, index } of rolls.slice(BOARDS_OF_A_KIND)) expect(board.holes.length, `board ${index}`).toBeGreaterThan(1);
  });
  it('say what has to be done on this board', () => {
    expect(rolls.filter(({ board }) => board.gate).map(({ index }) => index)).toEqual(WITH_GATE);
    expect(rolls.filter(({ board }) => board.waters.length > 0 && !board.gate).map(({ index }) => index)).toEqual(WITH_BRIDGE);
    const said = (board: number) => balance.instructions(config(), 3, { board, mirrored: false, row: [], spots: [] }).en;
    expect(said(16)).toContain('open the gate');
    expect(said(18)).toContain('bridge');
    expect(said(17)).toContain('holes');
  });
  it('speak to every child', () => {
    for (const phrase of Object.values(S)) expect(phraseProblems(phrase), phrase.en).toEqual([]);
  });
});
