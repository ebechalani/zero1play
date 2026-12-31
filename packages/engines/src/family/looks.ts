// What people look like, as a few numbers. `faces.ts` draws them.
import type { Rng } from '@zero1/core';
import type { Sex } from './kin.ts';

export type Age = 'baby' | 'child' | 'grown' | 'old' | 'great';

export interface Look {
  /** From light to dark: 0 to 5. */
  skin: number;
  /** Black, dark brown, chestnut, ginger, blond, grey, white. */
  hair: number;
  style: Style;
  /** The colour of the clothes and of a headscarf. */
  wear: number;
  glasses?: true;
  beard?: 'full' | 'moustache';
}

export const STYLES = {
  baby: { f: ['curl', 'bow'], m: ['curl', 'tuft'] },
  child: { f: ['pigtails', 'long', 'puffs', 'bob', 'ponytail', 'curls', 'braid'], m: ['short', 'curly', 'spiky', 'part', 'buzz', 'fringe'] },
  grown: { f: ['waves', 'scarf', 'bob', 'curls', 'bun', 'scarf-round', 'long', 'ponytail'], m: ['part', 'short', 'curly', 'bald', 'quiff', 'buzz'] },
  old: { f: ['bun', 'scarf', 'perm', 'bob', 'waves'], m: ['crown', 'part', 'cap', 'bald', 'quiff'] },
  great: { f: ['bun', 'perm', 'scarf'], m: ['crown', 'cap', 'part'] },
} as const satisfies Record<Age, Record<Sex, readonly string[]>>;
export type Style = (typeof STYLES)[Age][Sex][number];

const GREY = 5;
const WHITE = 6;
export const WEARS = 8;

interface Someone {
  id: string;
  sex: Sex;
  age: Age;
  parents: readonly string[];
}

/**
 * Children look like their parents: the skin lies between both, the hair comes from one of them. Hair, clothes and
 * glasses are dealt out like cards, so that nobody is a copy of somebody else.
 */
export function dress(people: readonly Someone[], rng: Rng): Map<string, Look> {
  const looks = new Map<string, Look>();
  /** The colour of the hair before it turned grey. Children take it from there. */
  const young = new Map<string, number>();
  const decks = new Map<string, Style[]>();
  const style = (age: Age, sex: Sex): Style => {
    const key = age + sex;
    if (!decks.get(key)?.length) decks.set(key, rng.shuffle([...STYLES[age][sex]]));
    return decks.get(key)!.shift()!;
  };
  const wears = rng.shuffle(Array.from({ length: 2 * WEARS }, (_, i) => i % WEARS));
  const common = rng.int(0, 4);
  for (const { id, sex, age, parents } of people) {
    const [one, other] = parents.map((parent) => looks.get(parent)!);
    const skin = one && other ? Math.max(0, Math.round((one.skin + other.skin) / 2 + rng.pick([-0.3, 0.3]))) : (one?.skin ?? Math.max(0, Math.min(5, common + rng.int(-1, 1))));
    const hair = parents.length > 0 ? young.get(rng.pick(parents))! : skin > 3 ? rng.int(0, 1) : rng.pick(skin === 3 ? [0, 0, 1, 2] : [0, 1, 1, 2, 2, 3, 4]);
    young.set(id, hair);
    const isOld = age === 'old' || age === 'great';
    const beard = sex === 'm' && (age === 'grown' || isOld) ? rng.pick([undefined, 'full', 'moustache'] as const) : undefined;
    looks.set(id, {
      skin, hair: age === 'great' ? WHITE : isOld ? rng.pick([GREY, GREY, WHITE]) : hair,
      style: style(age, sex), wear: wears.shift()!,
      ...(age !== 'baby' && rng.next() < (isOld ? 0.55 : 0.2) ? { glasses: true as const } : {}),
      ...(beard ? { beard } : {}),
    });
  }
  return looks;
}
