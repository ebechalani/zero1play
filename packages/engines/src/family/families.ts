// Invents families. Who belongs to whom is written down here, and only that: every word comes from `kin.ts`.
import type { Rng } from '@zero1/core';
import type { Relative, Sex } from './kin.ts';
import { dress, type Age, type Look } from './looks.ts';

export const KINDS = ['parents', 'one', 'half', 'grandparents'] as const;
export type Kind = (typeof KINDS)[number];

/**
 * How much of a family there is. `home`: parents, children and grandparents. `wide`: with uncles, aunts and cousins.
 * `little`: with a grown sister or brother who has children. `great`: with great-grandparents.
 */
export type Size = 'home' | 'wide' | 'little' | 'great';

/** Names are kept as ids. `strings.ts` writes them. */
export const NAMES = {
  young: {
    f: ['nour', 'maya', 'sara', 'zoe', 'jana', 'tala', 'mila', 'yara', 'dana', 'rita'],
    m: ['karim', 'sami', 'noah', 'jad', 'rami', 'tom', 'paul', 'ziad', 'theo', 'max'],
  },
  grown: {
    f: ['mary', 'nadia', 'rose', 'salma', 'julia', 'mona', 'sophia', 'martha', 'diana', 'joan'],
    m: ['joseph', 'george', 'farid', 'peter', 'michael', 'nabil', 'victor', 'charles', 'walid', 'mark'],
  },
} as const;
export type NameId = (typeof NAMES)['young' | 'grown'][Sex][number];

export interface Person extends Relative {
  name: NameId;
  age: Age;
  look: Look;
  /** The oldest have row 0. */
  row: number;
  /** `f` and `m` are the families of the child's mother and father, `h` is home. */
  side: Sex | 'h';
}

/** Nobody is more than this, so that every face fits a phone. */
export const MOST = 13;

type Draft = Omit<Person, 'name' | 'look'>;
/** The children of these two, and the partner of the one who grew up in this family. */
interface Branch {
  children: Draft[];
  partner?: Draft;
}

const other = (sex: Sex): Sex => (sex === 'f' ? 'm' : 'f');

export function inventFamily(kind: Kind, size: Size, rng: Rng, isFatherRight: boolean): Person[] {
  const either = (): Sex => rng.pick(['f', 'm']);
  const person = (id: string, sex: Sex, age: Age, side: Draft['side'], parents: readonly Draft[] = []): Draft => ({ id, sex, age, side, parents: parents.map((parent) => parent.id), row: 0 });
  const both = rng.shuffle<Sex>(['f', 'm']);
  const couple = (id: string, age: Age, side: Sex, parents: Draft[][] = [[], []]) => [person(`${id}-m`, 'm', age, side, parents[0]), person(`${id}-f`, 'f', age, side, parents[1])];

  // A family with one parent knows the parents of this one only, and so does one where a parent has another child.
  const sides: Sex[] = kind === 'parents' ? ['m', 'f'] : [either()];
  const oldest: Draft[] = [];
  const grandparents = new Map<Sex, Draft[]>();
  const oldSide = rng.pick(sides);
  for (const side of sides) {
    const elder = size === 'great' && side === oldSide ? couple('great', 'great', side) : [];
    oldest.push(...elder);
    const roots = rng.next() < 0.5 ? [elder, []] : [[], elder];
    grandparents.set(side, couple(`grand-${side}`, 'old', side, roots));
  }

  const parent = new Map(sides.map((sex) => [sex, person(`parent-${sex}`, sex, 'grown', 'h', grandparents.get(sex))]));
  const mine = [...parent.values()];
  if (kind === 'grandparents' && size === 'home') mine[0]!.isUnseen = true;

  /* ---------- The youngest ---------- */

  const me = person('me', either(), 'child', 'h', mine);
  const kids = [me];
  let home = mine;
  const half: Draft[] = [];
  if (kind === 'half') {
    const [shared] = mine as [Draft];
    const first = person('parent-first', other(shared.sex), 'grown', 'h');
    const second = person('parent-second', other(shared.sex), 'grown', 'h');
    me.parents = [first.id, shared.id];
    half.push(person('half', both[1]!, 'child', 'h', [shared, second]));
    home = [first, shared, second];
  }
  const branches = new Map<string, Branch>();
  if (size === 'little') {
    const grown = person('sibling', either(), 'grown', 'h');
    grown.parents = me.parents;
    kids.unshift(grown);
    const partner = person('sibling-partner', other(grown.sex), 'grown', 'h');
    const little = both.map((sex, i) => person(`little-${i}`, sex, rng.pick(['baby', 'child']), 'h', [grown, partner]));
    branches.set(grown.id, { children: little, partner });
  } else {
    const siblings = size === 'home' && kind !== 'half' ? both : both.slice(0, 1);
    siblings.forEach((sex, i) => {
      const sibling = person(`sibling-${i}`, sex, 'child', 'h');
      sibling.parents = me.parents;
      if (rng.next() < 0.5) kids.unshift(sibling);
      else kids.push(sibling);
    });
  }

  /* ---------- Uncles and aunts, left and right of the parents ---------- */

  const before: Draft[] = [];
  const after: Draft[] = [];
  if (size !== 'home') {
    const places: [Draft[], Sex][] = kind === 'parents' ? rng.pick([[[before, 'm'], [after, 'f']], [[before, 'm'], [after, 'f']], [[after, 'f'], [after, 'f']], [[before, 'm'], [before, 'm']]]) : [[before, sides[0]!], [after, sides[0]!]];
    // Another generation needs room.
    const wanted = size === 'wide' || (size === 'great' && sides.length < 2 && kind !== 'half') ? places : places.slice(0, 1);
    wanted.forEach(([place, side], i) => {
      const relative = person(`relative-${i}`, both[i]!, 'grown', side, grandparents.get(side));
      place.push(relative);
      branches.set(relative.id, { children: [person(`cousin-${i}`, either(), 'child', side, [relative])] });
    });
  }

  /* ---------- More of them, as long as there is room ---------- */

  const everybody = () => [...oldest, ...[...grandparents.values()].flat(), ...before, ...home, ...after, ...kids, ...half, ...[...branches.values()].flatMap(({ partner, children }) => (partner ? [partner, ...children] : children))];
  const free = () => MOST - everybody().length;
  const uncles = [...before, ...after];
  for (const uncle of rng.shuffle(uncles)) {
    const branch = branches.get(uncle.id)!;
    if (free() > 0) {
      branch.partner = person(`${uncle.id}-partner`, other(uncle.sex), 'grown', uncle.side);
      for (const child of branch.children) child.parents = [uncle.id, branch.partner.id];
    }
  }
  for (const uncle of uncles) {
    const [cousin] = branches.get(uncle.id)!.children as [Draft];
    if (free() > 0 && kids.length + uncles.length < 5) branches.get(uncle.id)!.children.push({ ...cousin, id: `${cousin.id}-too`, sex: other(cousin.sex) });
  }

  /* ---------- Everybody in a row with those of the same generation ---------- */

  const childrenOf = (people: Draft[]) => people.flatMap(({ id }) => branches.get(id)?.children ?? []);
  /** A partner stands outside, where nobody of the family stands. */
  const withPartner = (people: Draft[], isOutsideFirst: boolean) =>
    people.flatMap((one, i) => {
      const partner = branches.get(one.id)?.partner;
      if (!partner) return [one];
      return (people.length > 1 ? i === 0 : isOutsideFirst) ? [partner, one] : [one, partner];
    });
  const grandchildren = childrenOf(kids);
  const elders = [...grandparents.values()].flat();
  const rows = [oldest, elders, [...withPartner(before, true), ...home, ...withPartner(after, false)], [...childrenOf(before), ...withPartner(kids, true), ...half, ...childrenOf(after)], grandchildren].filter((row) => row.length > 0);
  const people = rows.flatMap((row, i) => (isFatherRight ? row.toReversed() : row).map((one): Draft => ({ ...one, row: i })));

  /* ---------- Names and looks ---------- */

  const pools = { young: { f: rng.shuffle(NAMES.young.f), m: rng.shuffle(NAMES.young.m) }, grown: { f: rng.shuffle(NAMES.grown.f), m: rng.shuffle(NAMES.grown.m) } };
  const looks = dress(people, rng);
  return people.map((one) => ({ ...one, name: pools[one.age === 'child' || one.age === 'baby' ? 'young' : 'grown'][one.sex].shift()!, look: looks.get(one.id)! }));
}

/** Only these people, without ties to those who are not there. */
export function only(family: readonly Person[], keep: (person: Person) => boolean): Person[] {
  const people = family.filter(keep);
  const top = Math.min(...people.map(({ row }) => row));
  return people.map((person) => ({ ...person, row: person.row - top, parents: person.parents.filter((id) => people.some((one) => one.id === id)) }));
}
