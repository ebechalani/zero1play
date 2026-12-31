// Puts the ball, the toys and the keeper on the pitch, and tries it out: whatever children see can be scored.
import { createRng, type Rng } from '@zero1/core';
import { BALL, distance, GOALS, KEEPER, mix, POST, radians, SHAPES, THING_SIZE, towards, type Keeper, type Pitch, type ShapeName, type Spot, type Thing } from './pitch.ts';
import { speedFor } from './physics.ts';
import { goodShot, type Good } from './shots.ts';
import type { FootballRound } from './logic.ts';

export interface Arranged {
  pitch: Pitch;
  /** The shot that help shows. */
  good: Good;
}

/** Between two toys, so that the ball fits through or clearly does not. */
const ROOM = 0.35;
const TRIES = 30;

const between = (rng: Rng, from: number, to: number) => mix(from, to, rng.next());

function keeperFor({ keeper: way, goal, hard, board }: FootballRound, x: number, ball: Spot, rng: Rng): Keeper {
  const half = GOALS[goal] / 2;
  const free = half - POST - BALL;
  const covered = KEEPER.r + BALL;
  if (way === 'watches') {
    // Beside a post, and towards the end of a game a little further in.
    const side = rng.pick([-1, 1]);
    return { way, home: x + side * mix(half - 0.35, half * 0.45, hard), reach: 0, pace: 0, spread: 0 };
  }
  // He never gets so far that nothing is left of the corners.
  if (way === 'walks') return { way, home: x, reach: Math.max(0.12, free - covered - mix(1, 0.75, hard)), pace: mix(1.3, 2.1, hard), spread: 0 };
  // Behind a wall of players he looks at the far side, and a ball off the near board takes him by surprise.
  if (way === 'reacts' && board) return { way, home: x - Math.sign(ball.x - x), reach: 0.4, pace: 0.4, spread: 0 };
  if (way === 'reacts') return { way, home: x, reach: Math.max(0.2, free - covered * 0.6), pace: mix(0.45, 0.65, hard), spread: 0 };
  return { way, home: x, reach: half - 0.3, pace: 4.6, spread: 0 };
}

const fits = (things: Thing[], thing: Thing, { width, ball }: Pick<Pitch, 'width' | 'ball'>, lane: Spot) =>
  thing.x > thing.r + 0.15 && thing.x < width - thing.r - 0.15 && thing.y > KEEPER.y + 1.3 &&
  distance(thing, ball) > thing.r + BALL + 0.9 && beside(thing, ball, lane) > thing.r + BALL + 0.24 &&
  things.every((other) => distance(thing, other) > thing.r + other.r + ROOM);

/** How far a toy stands from the straight way between two spots. */
function beside(toy: Spot, from: Spot, to: Spot): number {
  const length = distance(from, to);
  return Math.abs((to.x - from.x) * (from.y - toy.y) - (from.x - toy.x) * (to.y - from.y)) / length;
}

/** Toys that stand in the way, each on some line from the ball to the goal. One lane into a corner stays free. */
function scatter(rng: Rng, pitch: Pitch, count: number): Thing[] {
  const { ball, goal } = pitch;
  const things: Thing[] = [];
  const lane: Spot = { x: goal.x + rng.pick([-1, 1]) * (goal.width / 2 - POST - BALL - 0.15), y: 0 };
  for (let i = 0; i < count * 20 && things.length < count; i++) {
    const kind = things.length % 3 === 2 ? 'player' : 'cone';
    const aim: Spot = { x: goal.x + between(rng, -1, 1) * goal.width, y: 0 };
    const share = between(rng, 0.25, 0.7);
    const thing: Thing = { kind, x: mix(ball.x, aim.x, share), y: mix(ball.y, aim.y, share), r: THING_SIZE[kind] };
    if (fits(things, thing, pitch, lane)) things.push(thing);
  }
  return things;
}

/** Players side by side, as at a free kick. No ball fits between them, and none passes them on the straight way into the goal. */
function wall(rng: Rng, { ball, goal, width }: Pitch): Thing[] {
  const r = THING_SIZE.player;
  const gap = 2 * r + 0.1;
  const [left, right] = [-1, 1].map((side) => towards(ball, { x: goal.x + side * (goal.width / 2 - POST - BALL), y: 0 }));
  const middle = radians((left + right) / 2);
  const away = distance(ball, { x: goal.x, y: 0 }) * between(rng, 0.3, 0.38);
  const open = 2 * away * Math.tan(radians((right - left) / 2));
  const count = Math.max(2, Math.ceil((open + 0.2 - 2 * (r + BALL)) / gap) + 1);
  return Array.from({ length: count }, (_, i): Thing => {
    const along = (i - (count - 1) / 2) * gap;
    return { kind: 'player', x: ball.x + away * Math.sin(middle) + along * Math.cos(middle), y: ball.y - away * Math.cos(middle) + along * Math.sin(middle), r };
  }).filter(({ x }) => x > r && x < width - r);
}

function draft(round: FootballRound, shape: ShapeName, rng: Rng, toys: number): Pitch {
  const { width, depth } = SHAPES[shape];
  const goal = { x: width / 2, width: GOALS[round.goal] };
  // Next to a board it is easy to see that the board can help. Any nearer, and the wall would hide that way, too.
  const aside = (round.board ? width / 2 - between(rng, 2.3, 2.9) : between(rng, mix(0, 0.06, round.hard), mix(0.12, 0.28, round.hard)) * width) * rng.pick([-1, 1]);
  const ball = { x: goal.x + aside, y: depth - between(rng, 1.9, mix(2.7, 2.1, round.hard)) };
  const far = distance(ball, { x: goal.x, y: 0 });
  // Where the keeper only watches, even the gentlest kick gets there.
  const softest = round.keeper === 'watches' ? speedFor(far * 1.25) : speedFor(far * 0.6);
  const pitch: Pitch = { width, depth, goal, ball, things: [], keeper: keeperFor(round, goal.x, ball, rng), softest };
  const things = round.board ? wall(rng, pitch) : scatter(rng, pitch, toys);
  return { ...pitch, things };
}

/** Degrees that the aim may at least be off. */
function slackFor({ keeper, goal, board, toys }: FootballRound): number {
  if ((goal === 'small' && keeper === 'walks') || (board && keeper === 'child')) return 1;
  if (board || keeper === 'reacts') return 1.5;
  return keeper === 'watches' && toys === 0 ? 4 : 2;
}

/** The pitch of a round for a screen of this shape. The same round always looks the same. */
export function arrange(round: FootballRound, shape: ShapeName): Arranged {
  const rng = createRng(round.seed);
  const attempt = (round: FootballRound, toys: number): Arranged | null => {
    for (let i = 0; i < TRIES; i++) {
      const pitch = draft(round, shape, rng, toys);
      const straight = goodShot(pitch, { boards: 1 });
      if (round.board ? straight : !straight) continue;
      // One bounce is enough: two can neither be foreseen nor aimed at.
      const good = straight ?? goodShot(pitch, { boards: 2 });
      if (good && good.slack >= slackFor(round)) return { pitch, good };
    }
    return null;
  };
  const found = attempt(round, round.toys);
  if (found) return found;
  // Rather an easier round than one that nobody can solve.
  for (let toys = round.toys; toys >= 0; toys--) {
    const easier = attempt({ ...round, board: false, hard: 0 }, toys);
    if (easier) return easier;
  }
  throw new Error('An empty pitch always has a good shot');
}
