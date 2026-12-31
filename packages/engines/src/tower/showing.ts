// The shown solution: which positions somebody sees, and when. The player goes on after a few seconds,
// so also the longest way has to be over by then.
import { move, solve, type Puzzle, type Sticks } from './rules.ts';

/** Milliseconds. When the first ring moves, how long every move takes if there is time, and the end of the last one. */
const START = 300;
const WISHED = 800;
const END = 5300;
/** The first moves can be followed by everybody, also when the others have to hurry. */
const SLOWLY = 2;
const SLOW = 600;
/** More moves than this are a flicker, so a very long way is shown in bigger steps. */
const MOST = 31;

/** `times[i]` is when the way to `states[i]` begins. There is one more time than states. */
export function shownIn(puzzle: Puzzle, sticks: Sticks, wish: number, speed: number): { states: Sticks[]; times: number[] } {
  const all: Sticks[] = [];
  for (const by of solve(puzzle, sticks, wish)) all.push(move(all.at(-1) ?? sticks, by));
  const stride = Math.ceil(all.length / MOST);
  const states = all.filter((_, i) => (all.length - 1 - i) % stride === 0);
  const wished = WISHED / speed;
  const isShort = states.length * wished <= END - START;
  const slow = Math.min(wished, SLOW);
  const quick = (END - START - SLOWLY * slow) / Math.max(1, states.length - SLOWLY);
  const times = [START];
  for (const i of states.keys()) times.push(times[i] + (isShort ? wished : i < SLOWLY ? Math.max(slow, quick) : Math.min(slow, quick)));
  return { states, times };
}
