// Tries shots before anybody sees them: is there a good one, and which way does it take?
import { BALL, clamp, type Aim, type Pitch, type Spot } from './pitch.ts';
import { advance, HARDEST, kick, worldOf, type World } from './physics.ts';

export interface Played {
  end: 'goal' | 'caught' | 'out' | 'touch';
  /** Boards that the ball hit on its way. */
  boards: number;
  world: World;
}

interface Watch {
  /** Ends the shot when the ball touches a toy or a post. */
  clean?: boolean;
  /** Ends the shot at this many boards. */
  boards?: number;
  /** Sees every step. */
  see?(world: World): void;
}

/** Plays one shot to its end. */
export function play(pitch: Pitch, aim: Aim, { clean, boards: most = Infinity, see }: Watch = {}, start = worldOf(pitch)): Played {
  const world = kick(pitch, start, aim);
  let boards = 0;
  while (world.phase === 'rolling') {
    advance(pitch, world);
    see?.(world);
    const kind = world.event?.kind;
    if (kind === 'board' && ++boards >= most) return { end: 'touch', boards, world };
    if (clean && (kind === 'thing' || kind === 'post')) return { end: 'touch', boards, world };
  }
  return { end: world.phase === 'net' ? 'goal' : world.phase === 'caught' ? 'caught' : 'out', boards, world };
}

/** The keeper guards everything that he can walk to at once, so a shot that passes him is always good. */
export function withoutLuck(pitch: Pitch): Pitch {
  const { keeper } = pitch;
  return keeper.way === 'walks' ? { ...pitch, keeper: { ...keeper, way: 'watches', spread: keeper.reach } } : pitch;
}

export const speedAt = ({ softest }: Pitch, power: number) => softest + (HARDEST - softest) * power;
/** 0 is the gentlest kick of this pitch, 1 the hardest. */
export const powerOf = ({ softest }: Pitch, speed: number) => clamp((speed - softest) / (HARDEST - softest), 0, 1);

/** Degrees between two tries, and the widest one to either side. */
const TURN = 1;
const WIDEST = 84;
const POWERS = [0.4, 0.7, 1];

export interface Good extends Aim {
  boards: number;
  /** So many degrees may the aim be off, to either side. */
  slack: number;
}

/**
 * The best shot: with as few boards as possible, and from the middle of the widest gap, so that
 * a small hand can do it as well. Null when there is none.
 */
export function goodShot(pitch: Pitch, { boards: most = 3 } = {}): Good | null {
  const field = withoutLuck(pitch);
  let best: Good | null = null;
  for (const power of POWERS) {
    const speed = speedAt(pitch, power);
    let [from, boards] = [0, -1];
    const close = (to: number) => {
      if (boards < 0) return;
      const good: Good = { angle: (from + to) / 2, speed, boards, slack: (to - from) / 2 };
      if (!best || good.boards < best.boards || (good.boards === best.boards && good.slack > best.slack)) best = good;
    };
    for (let angle = -WIDEST; angle <= WIDEST + TURN; angle += TURN) {
      const shot = angle > WIDEST ? null : play(field, { angle, speed }, { clean: true, boards: most });
      const now = shot?.end === 'goal' ? shot.boards : -1;
      if (now === boards) continue;
      close(angle - TURN);
      [from, boards] = [angle, now];
    }
  }
  return best;
}

/** Points on the way of the ball, the same distance apart. A keeper who walks about is not on it: nobody can look into the future. */
export function wayOf(pitch: Pitch, aim: Aim, length: number, gap = 0.5): Spot[] {
  const points: Spot[] = [];
  let [way, last] = [0, { x: pitch.ball.x, y: pitch.ball.y } as Spot];
  const { keeper } = pitch;
  const field = keeper.way === 'watches' ? pitch : { ...pitch, keeper: { ...keeper, way: 'watches' as const, home: Infinity } };
  play(field, aim, {
    see: ({ x, y }) => {
      const before = Math.floor(way / gap);
      way += Math.hypot(x - last.x, y - last.y);
      last = { x, y };
      if (way <= length && Math.floor(way / gap) > before && way > BALL * 2) points.push(last);
    },
  });
  return points;
}
