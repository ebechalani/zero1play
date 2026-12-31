// What stands in the little world, and which places it has. Plain facts without any pictures or words.

export const RELATIONS = ['in', 'on', 'under', 'behind', 'front', 'beside', 'between', 'left', 'right'] as const;
export type Relation = (typeof RELATIONS)[number];

/** What a thing can hide in, on or behind, and every place that can be seen clearly there. */
export const MARKS = {
  table: ['on', 'under', 'behind', 'front', 'beside'],
  chair: ['on', 'under', 'behind', 'front', 'beside'],
  bed: ['on', 'under', 'behind', 'front', 'beside'],
  cupboard: ['in', 'on', 'under', 'behind', 'front', 'beside'],
  box: ['in', 'behind', 'front', 'beside'],
  basket: ['in', 'behind', 'front', 'beside'],
  house: ['in', 'on', 'behind', 'front', 'beside'],
  tree: ['under', 'behind', 'front', 'beside'],
} as const satisfies Record<string, readonly Relation[]>;
export type MarkId = keyof typeof MARKS;
export const MARK_IDS = Object.keys(MARKS) as MarkId[];
/** These stand on grass. A box and a basket go anywhere, everything else stands in a room. */
const OUTSIDE: readonly MarkId[] = ['house', 'tree'];
const ANYWHERE: readonly MarkId[] = ['box', 'basket'];
export const isOutside = (marks: readonly MarkId[]) => marks.some((id) => OUTSIDE.includes(id));
/** Two different marks that can stand in the same world. */
export const PAIRS: readonly (readonly [MarkId, MarkId])[] = MARK_IDS.flatMap((a) =>
  MARK_IDS.filter((b) => a !== b && (ANYWHERE.includes(a) !== ANYWHERE.includes(b) || (!ANYWHERE.includes(a) && isOutside([a]) === isOutside([b])))).map((b) => [a, b] as const),
);

/** Somebody with a left and a right side of their own. */
export const PEOPLE = ['robot', 'child', 'bear'] as const;
export type PersonId = (typeof PEOPLE)[number];
/** What we see of a person, and of a hand: the front is the face or the palm. */
export type Seen = 'front' | 'back';
export type Side = 'left' | 'right';
export const otherSide = (side: Side): Side => (side === 'left' ? 'right' : 'left');

/**
 * One little world. One mark stands alone, two different ones have a place between them. A person
 * stands alone, or between two marks of the same kind.
 */
export interface World {
  marks: MarkId[];
  person: { id: PersonId; seen: Seen } | null;
  /** Mirrors everything that is not about left and right. */
  flip: boolean;
  /** Colour of the wall, from 0 to 3. */
  tint: number;
}

/**
 * A place in a world: what it is called, and by what. `mark` counts the marks from the left,
 * `side` is the side of the person. `other` is the second spot of the same name, on the other side.
 */
export interface Place {
  at: Relation;
  mark?: number;
  side?: Side;
  other?: boolean;
}
/** Places travel as short words such as `0:on`, `me:left` or `1:in:left`, so that a round stays plain data. */
export type PlaceId = string;

export const placeId = ({ at, mark, side, other }: Place): PlaceId => [mark ?? 'me', at, side, other ? 'other' : undefined].filter((part) => part !== undefined).join(':');
export function placeOf(id: PlaceId): Place {
  const [owner, at, ...rest] = id.split(':');
  return {
    at: at as Relation,
    ...(owner === 'me' ? {} : { mark: Number(owner) }),
    ...(rest.includes('left') ? { side: 'left' as const } : rest.includes('right') ? { side: 'right' as const } : {}),
    ...(rest.includes('other') ? { other: true } : {}),
  };
}

/** Which side of the person is on the left of the picture: their own left when we see their back. */
export const sideAt = (seen: Seen, isLeftInPicture: boolean): Side => ((seen === 'back') === isLeftInPicture ? 'left' : 'right');

/** Only these fit beside a person. */
const FLANKING: readonly Relation[] = ['in', 'on', 'under', 'front'];

/** Every place of a world, each of them on its own spot. */
export function placesOf({ marks, person }: World): PlaceId[] {
  if (person && marks.length === 0) {
    // Seen from behind, "in front of the robot" is hidden behind it. That would be a riddle, not a question.
    const sides: Relation[] = person.seen === 'front' ? ['left', 'right', 'front', 'behind'] : ['left', 'right'];
    return sides.map((at) => placeId({ at }));
  }
  if (person) {
    return marks.flatMap((id, mark) => MARKS[id].filter((at) => FLANKING.includes(at)).map((at) => placeId({ at, mark, side: sideAt(person.seen, mark === 0) })));
  }
  if (marks.length === 1) {
    return [...MARKS[marks[0]].map((at) => placeId({ at, mark: 0 })), placeId({ at: 'beside', mark: 0, other: true })];
  }
  // What stands between two things also stands beside each of them, so nobody is asked for that here.
  return [...marks.flatMap((id, mark) => MARKS[id].filter((at) => at !== 'beside').map((at) => placeId({ at, mark }))), placeId({ at: 'between' })];
}

/** Whether words are also true for something that is at `real`. Two answers that are both true would be unfair. */
export function isTrueAt(world: World, said: PlaceId, real: PlaceId): boolean {
  const [a, b] = [placeOf(said), placeOf(real)];
  if (a.mark !== b.mark || a.side !== b.side) return false;
  if (a.at === b.at) return true;
  // The crown of a tree reaches far: whoever stands at the trunk is under it as well, and whoever is under it stands beside the trunk.
  if (a.mark === undefined || world.marks[a.mark] !== 'tree') return false;
  return a.at === 'under' ? b.at === 'front' || b.at === 'behind' : a.at === 'beside' && b.at === 'under';
}
