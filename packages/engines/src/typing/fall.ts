// Things that come down and wait on the grass. Pure, so that a test can play it without a screen.
export interface Faller {
  /** Which thing of the round it is. */
  index: number;
  lane: number;
  /** 0 above the sky, 1 on the grass. */
  y: number;
}
export interface Sky {
  /** Places side by side. */
  lanes: number;
  together: number;
  seconds: number;
  spots: readonly number[];
  /** Nothing falls: things stand in a row and wait. */
  calm: boolean;
}
export interface World {
  fallers: Faller[];
  /** The next thing that comes. */
  next: number;
  /** Those that had to leave because the sky became narrower. They come again before all others. */
  back: number[];
  /** Seconds until it may come. */
  pause: number;
}

export const newWorld = (): World => ({ fallers: [], next: 0, back: [], pause: 0 });

/** Those that wait on the grass do not hold up the others, but the meadow never gets crowded. */
const WAITING = 2;
const placesFor = ({ lanes, together, calm }: Sky) => Math.min(lanes, calm ? Math.max(3, together) : together > 1 ? together + WAITING : 1);

/** The free lane that is nearest to where the thing would like to be. Nobody lands on somebody else. */
function laneFor({ fallers }: World, { lanes, spots, calm }: Sky, index: number): number {
  const wish = calm ? 0 : spots[index % spots.length] * (lanes - 1);
  const free = Array.from({ length: lanes }, (_, lane) => lane).filter((lane) => !fallers.some((faller) => faller.lane === lane));
  return free.reduce((best, lane) => (Math.abs(lane - wish) < Math.abs(best - wish) ? lane : best));
}

/** Moves the world on. Returns what has just touched the grass. */
export function step(world: World, sky: Sky, dt: number): number[] {
  const landed: number[] = [];
  for (const faller of world.fallers) {
    if (faller.y >= 1) continue;
    faller.y = Math.min(1, faller.y + dt / sky.seconds);
    if (faller.y >= 1) landed.push(faller.index);
  }
  world.pause = Math.max(0, world.pause - dt);
  arrive(world, sky);
  return landed;
}

/** Lets the next one come when there is room for it. In calm mode all places fill at once. */
export function arrive(world: World, sky: Sky): void {
  while ((world.back.length > 0 || world.next < sky.spots.length) && world.fallers.length < placesFor(sky)) {
    const inAir = world.fallers.filter(({ y }) => y < 1).length;
    if (!sky.calm && world.fallers.length > 0 && (inAir >= sky.together || world.pause > 0)) return;
    const index = world.back.shift() ?? world.next++;
    const lane = laneFor(world, sky, index);
    world.fallers.push({ index, lane, y: sky.calm ? 1 : 0 });
    // Never two at the same height.
    world.pause = sky.seconds / (sky.together + 1);
  }
}

/** The sky became narrower: whoever stood outside of it moves to a free place. Those without one come again later: nobody may cover somebody else. */
export function resettle(world: World, sky: Sky): void {
  const fromLow = [...world.fallers].sort((a, b) => b.y - a.y || a.index - b.index);
  world.fallers = fromLow.slice(0, sky.lanes);
  world.back = [...world.back, ...fromLow.slice(sky.lanes).map(({ index }) => index)].sort((a, b) => a - b);
  for (const faller of world.fallers) if (faller.lane >= sky.lanes) faller.lane = laneFor(world, sky, faller.index);
}

/** The one that has been there for the longest time: it is the lowest, or stood on the grass first. */
export const current = ({ fallers }: World): Faller | undefined => fallers.reduce<Faller | undefined>((first, faller) => (first && first.y >= faller.y ? first : faller), undefined);

/** The lowest one that fits. */
export const lowest = (world: World, fits: (index: number) => boolean): Faller | undefined => current({ ...world, fallers: world.fallers.filter(({ index }) => fits(index)) });

export function takeAway(world: World, index: number): void {
  world.fallers = world.fallers.filter((faller) => faller.index !== index);
}

/** What the digits typed so far mean, when these numbers are on the screen. */
export function readNumber(typed: string, numbers: readonly number[]): 'right' | 'more' | 'wrong' {
  if (numbers.includes(Number(typed))) return 'right';
  return numbers.some((number) => String(number).startsWith(typed)) ? 'more' : 'wrong';
}
