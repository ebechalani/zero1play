// Which worlds and which places come in which round. Pure and quick, because every game plans at once.
import type { Difficulty, Rng } from '@zero1/core';
import { targetsFor } from '../kit/pictures.ts';
import { isTrueAt, MARK_IDS, PAIRS, PEOPLE, placeOf, placesOf, RELATIONS, sideAt, type MarkId, type PersonId, type PlaceId, type Relation, type Seen, type Side, type World } from './places.ts';

export interface PlaceWishes {
  places: readonly Relation[];
  /** Also ask for two conditions at once: "on the table, on the robot's left". */
  two: boolean;
}

/** What a round is about. `two` asks for a place and a side together. */
type Task = Relation | 'two';
const EASY: readonly Task[] = ['in', 'on', 'under'];
const WIDE: readonly Task[] = ['behind', 'front', 'beside', 'between'];
const SIDES: readonly Task[] = ['left', 'right'];

/** The tasks of a game, the easy ones first. What is new on a level comes more often. */
export function tasksFor(rng: Rng, { places, two }: PlaceWishes, rounds: number): Task[] {
  const chosen = [EASY, WIDE, SIDES].map((group) => group.filter((task) => places.includes(task as Relation)));
  const groups = [...chosen, two ? (['two'] as Task[]) : []].map((tasks, i) => ({ tasks, weight: [1, 2, 3, 3][i] })).filter(({ tasks }) => tasks.length > 0);
  // Three kinds at a time are enough: the youngest places have been learned by then.
  const used = groups.slice(-3);
  const total = used.reduce((sum, { weight }) => sum + weight, 0);
  let left = rounds;
  let seen = 0;
  return used.flatMap(({ tasks, weight }, i) => {
    seen += weight;
    const count = i === used.length - 1 ? left : Math.min(left, Math.round((rounds * seen) / total) - (rounds - left));
    left -= count;
    return targetsFor(rng, tasks, count);
  });
}

/** Only these stand on both sides of somebody. A bed is too wide. */
const FLANKS: readonly MarkId[] = ['table', 'chair', 'cupboard', 'box', 'basket'];

export interface Setting {
  world: World;
  answer: PlaceId;
}

/** Worlds that were shown in the last rounds, so that the next one looks different. */
export type Memory = string[];

/**
 * A world in which this task can be asked, and one place there. `progress` runs from 0 to 1 within
 * a game: later there are two things to look at, and people turn their face to us.
 */
export function settingFor(rng: Rng, task: Task, progress: number, choices: number, wishes: PlaceWishes, memory: Memory): Setting {
  const look = { flip: rng.next() < 0.5, tint: rng.int(0, 3) };
  if (task === 'left' || task === 'right' || task === 'two') {
    const person = { id: fresh(rng, PEOPLE, memory), seen: (progress < 0.5 ? 'back' : 'front') as Seen };
    const marks: MarkId[] = task === 'two' ? twice(fresh(rng, FLANKS, memory)) : [];
    const world: World = { marks, person, ...look };
    const places = placesOf(world).filter((id) => task === 'two' || placeOf(id).at === task);
    memory.push(marks[0] ?? person.id, person.id);
    return { world, answer: rng.pick(places) };
  }
  const fits = (marks: readonly MarkId[], count: number) => {
    const options = optionsIn({ marks: [...marks], person: null, ...look }, wishes);
    return options.length >= count && options.some((id) => placeOf(id).at === task);
  };
  const isNew = (marks: readonly MarkId[]) => !marks.some((id) => memory.slice(-3).includes(id));
  const alone = MARK_IDS.map((id) => [id]);
  const lists: (readonly (readonly MarkId[])[])[] = progress < 0.45 ? [alone, PAIRS] : [PAIRS, alone];
  // The very first round of the youngest needs only two answers. Otherwise there are as many as the level says, if possible.
  const counts = [progress === 0 ? 2 : choices, 2, 1];
  const candidates = counts.flatMap((count) => {
    const fitting = lists.map((list) => list.filter((marks) => fits(marks, count)));
    return [...fitting.map((list) => list.filter(isNew)), ...fitting];
  });
  const marks = rng.pick(candidates.find((list) => list.length > 0)!);
  memory.push(...marks);
  const world: World = { marks: [...marks], person: null, ...look };
  return { world, answer: rng.pick(placesOf(world).filter((id) => placeOf(id).at === task)) };
}

const twice = (id: MarkId): MarkId[] => [id, id];
const fresh = <T extends string>(rng: Rng, list: readonly T[], memory: Memory): T => {
  const last = memory.slice(-2);
  const rest = list.filter((id) => !last.includes(id));
  return rng.pick(rest.length > 0 ? rest : list);
};

/** The places of a world that this level knows. */
const optionsIn = (world: World, { places }: PlaceWishes) => placesOf(world).filter((id) => !placeOf(id).other && places.includes(placeOf(id).at));

/** Several places to choose from. Exactly one of them is true, and the others are as close to it as possible. */
export function choicesFor(rng: Rng, { world, answer }: Setting, count: number, wishes: PlaceWishes): PlaceId[] {
  const real = placeOf(answer);
  const wrong = rng.shuffle(placesOf(world).filter((id) => !placeOf(id).other && !isTrueAt(world, id, answer)));
  const known = (id: PlaceId) => Number(world.person !== null || wishes.places.includes(placeOf(id).at));
  /** The same place on the other side, or another place at the same thing. */
  const near = (id: PlaceId) => {
    const place = placeOf(id);
    if (world.person && world.marks.length > 0) return Number(place.at === real.at) * 2 + Number(place.side === real.side);
    return Number(place.at === 'left' || place.at === 'right');
  };
  const usable = wrong.filter((id) => known(id));
  // A game about one single place still needs something to choose from.
  const pool = usable.length > 0 ? usable : wrong;
  const options = [plain(answer), ...pool.sort((a, b) => near(b) - near(a)).slice(0, count - 1)];
  // Always in the same order, so that nobody has to search: like the places in the world, from top to bottom.
  return options.sort((a, b) => orderOf(a) - orderOf(b));
}
const plain = (id: PlaceId): PlaceId => id.replace(':other', '');
const orderOf = (id: PlaceId) => (placeOf(id).mark ?? 0) * 20 + (placeOf(id).side === 'right' ? 10 : 0) + RELATIONS.indexOf(placeOf(id).at);

/** Several places in one world, none of which could be taken for another. At least one place stays empty. */
export function errandsFor(rng: Rng, { world, answer }: Setting, count: number, wishes: PlaceWishes): PlaceId[] {
  const errands = [plain(answer)];
  const others = rng.shuffle(placesOf(world).filter((id) => !placeOf(id).other && (world.person !== null || wishes.places.includes(placeOf(id).at))));
  const spots = placesOf(world).length;
  for (const id of others) {
    if (errands.length >= Math.min(count, spots - 1)) break;
    if (errands.every((done) => !isTrueAt(world, id, done) && !isTrueAt(world, done, id))) errands.push(id);
  }
  return rng.shuffle(errands);
}

/* ---------- Hands ---------- */

export interface HandWishes {
  /** How far things are turned at most, in degrees. */
  turn: number;
  palms: boolean;
  people: boolean;
}
export interface HandTask {
  who: 'hand' | PersonId;
  /** Whose left or right it is: always their own. */
  side: Side;
  seen: Seen;
  /** Clockwise, in degrees. */
  turn: number;
  /** Which colour of skin, from 0 to 2. */
  skin: number;
}

/** Hands and people for a whole game, more and more turned. Left and right come equally often, and never more than twice in a row. */
export function handsFor(rng: Rng, { turn, palms, people }: HandWishes, rounds: number, difficulty: Difficulty): HandTask[] {
  const sides: Side[] = [];
  for (let i = 0; i < rounds; i++) {
    const lefts = sides.filter((side) => side === 'left').length;
    const last = sides.slice(-2);
    const must: Side | null = last.length === 2 && last[0] === last[1] ? (last[0] === 'left' ? 'right' : 'left') : null;
    sides.push(must ?? (lefts * 2 > i ? 'right' : lefts * 2 < i ? 'left' : rng.pick(['left', 'right'] as const)));
  }
  let person = rng.int(0, 2);
    return sides.map((side, i): HandTask => {
    const progress = rounds === 1 ? 1 : i / (rounds - 1);
    // Every other round, after a first one that everybody can do.
    const isPerson = people && i % 2 === 1;
    const reach = turn * Math.min(1, 0.3 + 0.9 * progress);
    const away = turn < 30 ? rng.int(-turn, turn) : Math.round((rng.next() < 0.5 ? 1 : -1) * (reach * (0.6 + 0.4 * rng.next())) / 15) * 15;
    if (isPerson) {
      // Turning a person comes only on the last level, and only late.
      const isTumbling = difficulty === 3 && progress > 0.5;
      return { who: PEOPLE[person++ % 3], side, seen: progress < (difficulty === 3 ? 0.2 : 0.5) ? 'back' : 'front', turn: isTumbling ? Math.sign(away || 1) * Math.min(turn, rng.pick([90, 135, 180])) : 0, skin: 0 };
    }
    return { who: 'hand', side, seen: palms && i > 0 && (difficulty === 3 ? rng.next() < 0.6 : i % 4 === 2) ? 'front' : 'back', turn: away, skin: rng.int(0, 2) };
  });
}
/** On which side of the picture their own left or right hand is, when they stand upright. */
export const inPicture = (side: Side, seen: Seen): Side => (sideAt(seen, true) === side ? 'left' : 'right');
