// Somebody who can play: follows the way with a steady hand, and waits for the bridge. For the tests.
import { distance, placeOf, placesOf, type Point } from './board.ts';
import { advance, atMost, bridgeOn, newWorld, wayOn, type Happening, type Play, type World } from './world.ts';

const LIMIT = 90;

export interface Flight {
  world: World;
  news: Happening[];
  /** Everywhere the ball has been. */
  trace: Point[];
}

/** How a good player holds the board to bring the ball to a point. */
function handFor({ ball, speed }: World, { board, pace }: Play, to: Point): Point {
  const slope = board.slopes.find((entry) => distance(entry, placeOf(board, ball)) < 0.1);
  const wish = { x: (to.x - ball.x) * 14 - speed.x * 5 + pace.drag * speed.x, y: (to.y - ball.y) * 14 - speed.y * 5 + pace.drag * speed.y };
  return atMost({ x: wish.x / pace.pull - (slope?.down.x ?? 0) * 0.45, y: wish.y / pace.pull - (slope?.down.y ?? 0) * 0.45 }, 1);
}

/** Plays until the ball has arrived or fallen. */
export function fly(play: Play): Flight {
  let world = newWorld(play);
  const news: Happening[] = [];
  const trace: Point[] = [];
  const wet = play.board.waters.flatMap(placesOf);
  const isWet = (point: Point) => wet.some((place) => distance(place, point) < 0.01);
  /** The place it goes to. It keeps to it until it is there, so it does not hesitate between two ways. */
  let aim = world.ball;
  while (world.time < LIMIT && world.phase !== 'done' && world.falls === 0) {
    if (distance(world.ball, aim) < 0.12 || world.news.some(({ type }) => type === 'number' || type === 'open')) {
      const way = wayOn(world, play);
      const next = way[1] ?? way[0] ?? aim;
      if (!isWet(next)) aim = next;
      else if (play.board.waters.some((water) => {
        const bridge = bridgeOn(water, world.time, play.still);
        // It has just come, so there is time enough to cross.
        return distance(bridge.at, next) < 0.02 && (play.still || distance(bridgeOn(water, world.time + 0.9, false).at, next) < 0.02);
      })) aim = way[2]!;
    }
    world = advance(world, play, handFor(world, play, aim));
    news.push(...world.news);
    trace.push(world.ball);
  }
  return { world, news, trace };
}
