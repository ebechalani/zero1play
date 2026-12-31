// Who somebody is to somebody else, worked out from parents and children alone. No screen and no words here:
// a kinship is a name such as `aunt-f`, and `words.ts` writes it in three languages.
import type { Lang } from '@zero1/core';

export type Sex = 'f' | 'm';

/** All that a family has to say about itself. */
export interface Relative {
  id: string;
  sex: Sex;
  parents: readonly string[];
  /** Belongs to the family, but its place in the tree stays empty. */
  isUnseen?: true;
}
export type Family = readonly Relative[];

/**
 * As exact as the most exact of our languages, which is Arabic: `-f` and `-m` at the end say whether the way leads
 * through a woman or a man. `aunt-f` is a sister of my mother. `cousin-f-mf` is a girl, a child of my father's sister.
 */
export type Kin =
  | 'mother' | 'father' | 'stepmother' | 'stepfather' | 'daughter' | 'son' | 'wife' | 'husband'
  | 'sister' | 'brother' | `half-sister-${Sex}` | `half-brother-${Sex}`
  | 'grandmother' | 'grandfather' | 'granddaughter' | 'grandson' | 'great-grandmother' | 'great-grandfather'
  | `aunt-${Sex}` | `uncle-${Sex}` | `uncles-wife-${Sex}` | `aunts-husband-${Sex}`
  | `cousin-${Sex}-${Sex}${Sex}` | `niece-${Sex}` | `nephew-${Sex}`;

export const find = <P extends Relative>(family: readonly P[], id: string): P => family.find((person) => person.id === id)!;

const isWoman = (family: Family, id: string) => find(family, id).sex === 'f';

/** Everybody somebody descends from, each with the way up to them. The nearest come first. */
function above(family: Family, id: string): string[][] {
  const ways = [[id]];
  for (const way of ways) for (const parent of find(family, way.at(-1)!).parents) ways.push([...way, parent]);
  return ways;
}

/** Up to the nearest forefather that both share, and down again: `up` begins with one, `down` ends with the other. */
function meet(family: Family, from: string, to: string): { up: string[]; down: string[] } | null {
  let best: { up: string[]; down: string[] } | null = null;
  const theirs = above(family, to);
  for (const up of above(family, from)) {
    for (const way of theirs) {
      if (way.at(-1) !== up.at(-1) || (best && best.up.length + best.down.length <= up.length + way.length)) continue;
      best = { up, down: way.toReversed() };
    }
  }
  return best;
}

/** Those with whom somebody has children. */
export const partnersOf = (family: Family, id: string) => [...new Set(family.flatMap(({ parents }) => (parents.includes(id) ? parents : [])))].filter((other) => other !== id);

/** They share one parent, and each of them has another one of their own. */
function areHalf(family: Family, one: string, other: string): boolean {
  const [a, b] = [find(family, one).parents, find(family, other).parents];
  return a.length > 1 && b.length > 1 && a.filter((id) => b.includes(id)).length === 1;
}

/** Who `to` is to `from`. Null for the same person, and for ties that have no word here. */
export const kinOf = (family: Family, from: string, to: string): Kin | null => (from === to ? null : (byBirth(family, from, to) ?? byPartner(family, from, to)));

function byBirth(family: Family, from: string, to: string): Kin | null {
  const sex = find(family, to).sex;
  const pick = <F, M>(woman: F, man: M) => (sex === 'f' ? woman : man);
  const way = meet(family, from, to);
  if (!way) return null;
  const { up, down } = way;
  const sexOf = (id: string) => find(family, id).sex;
  switch (`${up.length - 1}${down.length - 1}`) {
    case '10': return pick('mother', 'father');
    case '20': return pick('grandmother', 'grandfather');
    case '30': return pick('great-grandmother', 'great-grandfather');
    case '01': return pick('daughter', 'son');
    case '02': return pick('granddaughter', 'grandson');
    case '11': return areHalf(family, from, to) ? `${pick('half-sister', 'half-brother')}-${sexOf(up[1]!)}` : pick('sister', 'brother');
    case '21': return `${pick('aunt', 'uncle')}-${sexOf(up[1]!)}`;
    case '12': return `${pick('niece', 'nephew')}-${sexOf(down[1]!)}`;
    case '22': return `cousin-${sex}-${sexOf(up[1]!)}${sexOf(down[1]!)}`;
    default: return null;
  }
}

function byPartner(family: Family, from: string, to: string): Kin | null {
  const isTheirs = isWoman(family, to);
  for (const partner of partnersOf(family, to)) {
    if (partner === from) return isTheirs ? 'wife' : 'husband';
    const kin = byBirth(family, from, partner);
    if (kin === 'mother' || kin === 'father') return isTheirs ? 'stepmother' : 'stepfather';
    if (kin === 'aunt-f' || kin === 'aunt-m' || kin === 'uncle-f' || kin === 'uncle-m') return `${isTheirs ? 'uncles-wife' : 'aunts-husband'}-${kin.at(-1) as Sex}`;
  }
  return null;
}

/* ---------- Words ---------- */

/** English has one aunt and one cousin, French a cousin and a cousine, Arabic a word for every side of the family. */
export function wordOf(kin: Kin, lang: Lang): string {
  if (lang === 'ar') return kin;
  const [first, second] = kin.split('-') as [string, string];
  if (kin.startsWith('great')) return kin;
  if (first === 'half') return `half-${second}`;
  if (first === 'cousin') return lang === 'fr' ? `cousin-${second}` : 'cousin';
  return first === 'uncles' ? 'aunt' : first === 'aunts' ? 'uncle' : first;
}

/** Every word that is true. A half-sister is a sister, too. */
export function trueWords(kin: Kin, lang: Lang): string[] {
  const word = wordOf(kin, lang);
  return kin.startsWith('half-sister') ? [word, 'sister'] : kin.startsWith('half-brother') ? [word, 'brother'] : [word];
}

/** Everybody in the tree whom the word fits. */
export const allWho = <P extends Relative>(family: readonly P[], from: string, word: Kin, lang: Lang): P[] =>
  family.filter((person) => {
    const kin = person.isUnseen ? null : kinOf(family, from, person.id);
    return kin !== null && trueWords(kin, lang).includes(wordOf(word, lang));
  });

/* ---------- The way through the tree ---------- */

/**
 * The way to somebody, told as people tell it: my mother, her sister, her daughter. Whoever is the parent of both only
 * is on it when it would be too short without. Places that stay empty are left out.
 */
export function wayTo(family: Family, from: string, to: string): string[] {
  const way = meet(family, from, to);
  if (!way) {
    const partner = partnersOf(family, to).find((id) => id === from || byBirth(family, from, id) !== null);
    return partner === undefined ? [] : partner === from ? [to] : [...wayTo(family, from, partner), to];
  }
  const { up, down } = way;
  const isLong = up.length > 1 && down.length > 1 && up.length + down.length > 4;
  return [...up.slice(1, isLong ? -1 : undefined), ...down.slice(1)].filter((id) => !find(family, id).isUnseen);
}

/** Those between two people who follow each other on such a way, but are not named there: a shared parent, or an empty place. */
export function between(family: Family, from: string, to: string): string[] {
  const way = meet(family, from, to);
  return way ? [...way.up.slice(1), ...way.down.slice(1, -1)].filter((id) => id !== to) : [];
}
