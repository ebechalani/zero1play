import { createRng, EMPTY_CATALOG, LANGS, pickText, zActivity, type Difficulty, type Lang, type PlanContext } from '@zero1/core';
import { phraseProblems, type Locale } from '@zero1/i18n';
import { describe, expect, it } from 'vitest';
import { inventFamily, KINDS, MOST, only, type Size } from './families.ts';
import { allWho, kinOf, trueWords, wayTo, wordOf, type Kin, type Relative, type Sex } from './kin.ts';
import { faceFor, growTree, seat } from './layout.ts';
import { family, type FamilyConfig } from './logic.ts';
import { ME } from './plan.ts';
import { NAME, S } from './strings.ts';
import { divide } from './room.ts';
import { sentences } from './talk.ts';
import { WORDS } from './words.ts';

const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const SIZES: Size[] = ['home', 'wide', 'little', 'great'];
const LEVELS = [1, 2, 3] as const;

const person = (id: string, sex: Sex, ...parents: string[]): Relative => ({ id, sex, parents });
/** Written by hand: Mia and her family on both sides. */
const MIA: Relative[] = [
  person('Greta', 'f'), person('Gus', 'm'),
  person('Fern', 'f', 'Greta', 'Gus'), person('Fred', 'm'), person('Molly', 'f'), person('Mo', 'm'),
  person('Dad', 'm', 'Fern', 'Fred'), person('Mum', 'f', 'Molly', 'Mo'), person('Ute', 'f', 'Fern', 'Fred'), person('Uwe', 'm', 'Fern', 'Fred'),
  person('Ann', 'f', 'Molly', 'Mo'), person('Al', 'm', 'Molly', 'Mo'), person('Una', 'f'), person('Art', 'm'), person('New', 'f'),
  person('Mia', 'f', 'Mum', 'Dad'), person('Ben', 'm', 'Mum', 'Dad'), person('Hal', 'm', 'New', 'Dad'), person('Eve', 'f'),
  person('Cora', 'f', 'Ute'), person('Carl', 'm', 'Uwe', 'Una'), person('Kim', 'f', 'Ann', 'Art'), person('Kai', 'm', 'Al'),
  person('Nina', 'f', 'Ben', 'Eve'), person('Ned', 'm', 'Ben', 'Eve'),
];
const say = (from: string, to: string, lang: Lang) => WORDS.my[kinOf(MIA, from, to)!][lang];

describe('who somebody is', () => {
  it.each([
    ['Mum', 'my mother', 'ma mère', 'أُمِّي'],
    ['Dad', 'my father', 'mon père', 'أَبِي'],
    ['Ben', 'my brother', 'mon frère', 'أَخِي'],
    ['Hal', 'my half-brother', 'mon demi-frère', 'أَخِي مِنْ أَبِي'],
    ['New', 'my stepmother', 'ma belle-mère', 'زَوْجَةُ أَبِي'],
    ['Fern', 'my grandmother', 'ma grand-mère', 'جَدَّتِي'],
    ['Mo', 'my grandfather', 'mon grand-père', 'جَدِّي'],
    ['Greta', 'my great-grandmother', 'mon arrière-grand-mère', 'جَدَّتِي الْكُبْرَى'],
    ['Gus', 'my great-grandfather', 'mon arrière-grand-père', 'جَدِّي الْأَكْبَر'],
    ['Ute', 'my aunt', 'ma tante', 'عَمَّتِي'],
    ['Ann', 'my aunt', 'ma tante', 'خَالَتِي'],
    ['Uwe', 'my uncle', 'mon oncle', 'عَمِّي'],
    ['Al', 'my uncle', 'mon oncle', 'خَالِي'],
    ['Una', 'my aunt', 'ma tante', 'زَوْجَةُ عَمِّي'],
    ['Art', 'my uncle', 'mon oncle', 'زَوْجُ خَالَتِي'],
    ['Cora', 'my cousin', 'ma cousine', 'بِنْتُ عَمَّتِي'],
    ['Carl', 'my cousin', 'mon cousin', 'اِبْنُ عَمِّي'],
    ['Kim', 'my cousin', 'ma cousine', 'بِنْتُ خَالَتِي'],
    ['Kai', 'my cousin', 'mon cousin', 'اِبْنُ خَالِي'],
    ['Nina', 'my niece', 'ma nièce', 'بِنْتُ أَخِي'],
    ['Ned', 'my nephew', 'mon neveu', 'اِبْنُ أَخِي'],
  ])('to Mia: %s is %s, %s, %s', (to, ...words) => {
    expect(LANGS.map((lang) => say('Mia', to, lang))).toEqual([words[0], words[1], words[2]].map((_, i) => words[['en', 'fr', 'ar'].indexOf(LANGS[i]!)]));
  });

  it('works from every place in the tree', () => {
    const kin = (from: string, to: string) => kinOf(MIA, from, to);
    expect(kin('Mum', 'Mia')).toBe('daughter');
    expect(kin('Dad', 'Mum')).toBe('wife');
    expect(kin('Ute', 'Art')).toBe(null);
    expect(kin('Ann', 'Mia')).toBe('niece-f');
    expect(kin('Uwe', 'Ben')).toBe('nephew-m');
    expect(kin('Fern', 'Mia')).toBe('granddaughter');
    expect(kin('Kim', 'Mum')).toBe('aunt-f');
    expect(kin('Kim', 'Ben')).toBe('cousin-m-ff');
    expect(kin('Cora', 'Mia')).toBe('cousin-f-fm');
    expect(kin('Nina', 'Mia')).toBe('aunt-m');
    expect(kin('Hal', 'Mum')).toBe('stepmother');
    expect(kin('Mum', 'Hal')).toBe(null);
    expect(kin('Mia', 'Mia')).toBe(null);
    expect(kin('Cora', 'Kim')).toBe(null);
  });

  it('knows that everybody whom a word fits is right', () => {
    const all = (word: Kin, lang: Lang) => allWho(MIA, 'Mia', word, lang).map(({ id }) => id);
    expect(all('aunt-m', 'en')).toEqual(['Ute', 'Ann', 'Una']);
    expect(all('aunt-m', 'fr')).toEqual(['Ute', 'Ann', 'Una']);
    expect(all('aunt-m', 'ar')).toEqual(['Ute']);
    expect(all('cousin-f-mf', 'en')).toEqual(['Cora', 'Carl', 'Kim', 'Kai']);
    expect(all('cousin-f-mf', 'fr')).toEqual(['Cora', 'Kim']);
    expect(all('cousin-f-mf', 'ar')).toEqual(['Cora']);
    expect(all('brother', 'ar')).toEqual(['Ben', 'Hal']);
    expect(all('half-brother-m', 'en')).toEqual(['Hal']);
  });

  it('tells the way as people tell it', () => {
    const way = (to: string) => wayTo(MIA, 'Mia', to);
    expect(way('Mum')).toEqual(['Mum']);
    expect(way('Ben')).toHaveLength(2);
    expect(way('Hal')).toEqual(['Dad', 'Hal']);
    expect(way('Fern')).toEqual(['Dad', 'Fern']);
    expect(way('Greta')).toEqual(['Dad', 'Fern', 'Greta']);
    expect(way('Ann')).toEqual(['Mum', 'Ann']);
    expect(way('Kim')).toEqual(['Mum', 'Ann', 'Kim']);
    expect(way('Nina')).toEqual(['Ben', 'Nina']);
    expect(way('Una')).toEqual(['Dad', 'Uwe', 'Una']);
  });
});

describe('the words', () => {
  it('are the same for two ties exactly when the language has one word for both', () => {
    const kins = Object.keys(WORDS.my) as Kin[];
    for (const owner of ['my', 'her', 'his', 'of'] as const) {
      for (const lang of LANGS) for (const a of kins) for (const b of kins) expect(WORDS[owner][a][lang] === WORDS[owner][b][lang], `${owner} ${lang} ${a} ${b}`).toBe(wordOf(a, lang) === wordOf(b, lang));
    }
  });
  it('are typed well', () => {
    const all = [...Object.values(WORDS).flatMap((forms) => Object.values(forms)), ...Object.values(NAME), ...Object.values(S)] as Parameters<typeof phraseProblems>[0][];
    expect(all.flatMap((phrase) => phraseProblems(phrase).map((problem) => `${phrase.id}: ${problem}`))).toEqual([]);
  });
  it('need no other form of "de" and no doubled ل', () => {
    for (const { fr, ar } of Object.values(NAME)) {
      expect(fr).not.toMatch(/^[AEIOUÉH]/);
      expect(ar).not.toMatch(/^ل/);
    }
  });
});

/** Every family that can be invented. */
const everyFamily = (check: (people: ReturnType<typeof inventFamily>, name: string) => void) => {
  for (const kind of KINDS) for (const size of SIZES) for (const seed of SEEDS) check(inventFamily(kind, size, createRng(seed), seed % 2 === 0), `${kind} ${size} ${seed}`);
};

describe('invented families', () => {
  it('fit a phone, and nobody is there twice', () => {
    everyFamily((people, name) => {
      expect(people.length, name).toBeLessThanOrEqual(MOST);
      expect(new Set(people.map(({ id }) => id)).size, name).toBe(people.length);
      expect(new Set(people.map((one) => one.name)).size, name).toBe(people.length);
      expect(people.filter(({ id }) => id === ME), name).toHaveLength(1);
      expect(Math.max(...people.map(({ row }) => row)), name).toBeLessThanOrEqual(3);
      const seats = seat(people);
      expect(seats.cols, name).toBeLessThanOrEqual(6);
      // The smallest place for the tree when words lie below it, on the smallest phone.
      expect(faceFor(seats, { width: 336, height: 262 }), name).toBeGreaterThanOrEqual(48);
    });
  });
  it('are families: parents are older, and everybody belongs to the child', () => {
    everyFamily((people, name) => {
      for (const { id, parents, row } of people) {
        for (const parent of parents) expect(people.find((one) => one.id === parent)!.row, `${name} ${id}`).toBe(row - 1);
        if (id !== ME && !people.some(({ isUnseen }) => isUnseen)) expect(kinOf(people, ME, id) !== null || /partner|parent-/.test(id), `${name} ${id}`).toBe(true);
      }
    });
  });
  it('have nobody who looks like somebody else', () => {
    everyFamily((people, name) => expect(new Set(people.map(({ sex, age, look }) => JSON.stringify([sex, age, look]))).size, name).toBe(people.length));
  });
  it('stand side by side, and no two ribbons lie on each other', () => {
    everyFamily((people, name) => {
      const seats = seat(people);
      const tree = growTree(seats, { width: 1000, height: 600 });
      for (const one of people) for (const other of people) {
        if (one.id < other.id && one.row === other.row) expect(Math.abs(seats.x.get(one.id)! - seats.x.get(other.id)!), `${name} ${one.id} ${other.id}`).toBeGreaterThan(0.99);
      }
      const spans = tree.unions.map(({ parents, children }) => {
        const xs = [parents.reduce((sum, id) => sum + seats.x.get(id)!, 0) / parents.length, ...children.map((id) => seats.x.get(id)!)];
        return { row: seats.row.get(children[0]!)!, from: Math.min(...xs), to: Math.max(...xs), who: parents.join('+') };
      });
      for (const a of spans) for (const b of spans) if (a !== b && a.row === b.row) expect(a.to < b.from - 0.2 || b.to < a.from - 0.2, `${name}: ${a.who} ${a.from}-${a.to} and ${b.who} ${b.from}-${b.to}`).toBe(true);
    });
  });
  it('can be shown in part', () => {
    const people = only(inventFamily('parents', 'home', createRng(1), false), ({ age }) => age !== 'old');
    expect(Math.min(...people.map(({ row }) => row))).toBe(0);
    expect(people.find(({ id }) => id === ME)!.parents).toHaveLength(2);
  });
});

const context = (difficulty: Difficulty, seed: number, lang: Lang, rounds: number | null = null): PlanContext => ({
  lang, numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined,
  rules: { rounds, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
});
const everyRound = (check: (round: ReturnType<typeof family.plan>[number], name: string, lang: Lang, level: Difficulty) => void) => {
  for (const mode of ['name', 'find']) for (const kind of KINDS) for (const lang of LANGS) for (const level of LEVELS) for (const seed of SEEDS.slice(0, 20)) {
    const config = family.schema.parse({ mode, families: [kind] }) as FamilyConfig;
    for (const [i, round] of family.plan(config, context(level, seed, lang)).entries()) check(round, `${mode} ${kind} ${lang} level ${level} seed ${seed} round ${i}`, lang, level);
  }
};

describe('the questions', () => {
  it('have one right word, and all others are wrong and different', () => {
    everyRound(({ people, from, to, kin, choices }, name, lang) => {
      expect(kinOf(people, from, to), name).toBe(kin);
      expect(choices, name).toHaveLength(3);
      expect(new Set(choices.map((one) => WORDS.my[one][lang])).size, name).toBe(3);
      expect(choices.filter((one) => trueWords(kin, lang).includes(wordOf(one, lang))), name).toEqual([kin]);
    });
  });
  it('can be answered by looking at the tree', () => {
    everyRound(({ people, from, to, fits, decoy, kin }, name, lang) => {
      const seen = people.filter(({ isUnseen }) => !isUnseen).map(({ id }) => id);
      for (const id of [from, to, decoy, ...fits]) expect(seen, name).toContain(id);
      expect(fits, name).toContain(to);
      expect(fits, name).not.toContain(decoy);
      expect(decoy, name).not.toBe(from);
      expect(to, name).not.toBe(ME);
      for (const id of seen) {
        const theirs = kinOf(people, from, id);
        expect(fits.includes(id), `${name} ${id}`).toBe(theirs !== null && trueWords(theirs, lang).includes(wordOf(kin, lang)));
      }
      // Nobody has to guess whether an aunt is a sister of the mother or of the father when neither can be seen.
      const hidden = people.find(({ isUnseen }) => isUnseen);
      if (hidden) expect(/^(aunt|uncle|cousin|niece|nephew)/.test(kin), name).toBe(false);
      expect(wayTo(people, from, to).at(-1), name).toBe(to);
    });
  });
  it('grow with the level', () => {
    const asked = (level: Difficulty) => {
      const kins = new Set<string>();
      for (const seed of SEEDS) for (const { kin } of family.plan(family.schema.parse({}) as FamilyConfig, context(level, seed, 'en'))) kins.add(wordOf(kin, 'en'));
      return kins;
    };
    expect([...asked(1)].sort()).toEqual(['brother', 'father', 'grandfather', 'grandmother', 'mother', 'sister']);
    expect([...asked(2)].sort()).toEqual(['aunt', 'cousin', 'grandfather', 'grandmother', 'uncle']);
    for (const word of ['niece', 'nephew', 'great-grandmother', 'great-grandfather', 'granddaughter', 'son']) expect(asked(3)).toContain(word);
  });
  it('never ask for the same person twice in a row, and follow the number of rounds', () => {
    for (const seed of SEEDS) for (const level of LEVELS) for (const count of [1, 2, 5, 20]) {
      const rounds = family.plan(family.schema.parse({ families: [...KINDS] }) as FamilyConfig, context(level, seed, 'ar', count));
      expect(rounds).toHaveLength(count);
      if (level < 3) rounds.slice(1).forEach(({ to }, i) => expect(to, `level ${level} seed ${seed} round ${i + 1}`).not.toBe(rounds[i]!.to));
    }
  });
  it('are announced by an instruction that fits: about the child itself, or about two others', () => {
    const config = family.schema.parse({ families: [...KINDS] }) as FamilyConfig;
    const rounds = SEEDS.flatMap((seed) => family.plan(config, context(3, seed, 'en')));
    expect(new Set(rounds.map(({ from }) => from === ME)).size).toBe(2);
    for (const round of rounds) expect(family.instructions(config, 3, round).en).toContain(round.from === ME ? 'The star is you' : 'Two people are glowing');
  });
});

describe('the sentences', () => {
  it('write a word that begins with an alif without its vowel inside a sentence, in Arabic', () => {
    const write: Locale['t'] = (phrase, values = {}) => Object.entries(values).reduce((text, [key, value]) => text.replace(`{${key}}`, String(value)), typeof phrase === 'string' ? phrase : pickText(phrase, 'ar'));
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      for (const { people, from, to } of family.plan(family.schema.parse({}), { lang: 'ar', numerals: 'western', difficulty: 3, rules: zActivity.shape.rules.parse(undefined), rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined })) {
        const { fact, way } = sentences(write, people);
        for (const sentence of [fact(from, to), ...(way(from, to).ids.length === 1 ? way(from, to).words : [])]) {
          expect(sentence).not.toContain(' اِ');
          if (sentence.includes(' ابْنُ')) seen.add(sentence);
        }
      }
    }
    expect(seen.size).toBeGreaterThan(5);
  });
});

describe('the stage', () => {
  it('has room for everybody and for every word, on every screen', () => {
    const bad: string[] = [];
    for (const [width, height] of [[336, 376], [354, 480], [380, 620], [556, 246], [700, 300], [1010, 560], [1496, 896]] as const)
      for (const kind of KINDS)
        for (const size of SIZES)
          for (const seed of SEEDS.slice(0, 12))
            for (const words of [0, 2, 3, 4])
              for (const scale of [1, 1.4]) {
                const seats = seat(inventFamily(kind, size, createRng(seed), false));
                const { face, word, board, crown, trunk, isBeside, cols, gap } = divide({ width, height }, seats, words, scale);
                const rows = Math.ceil(words / cols);
                const beside = [board.height + rows * (word.height + gap), crown.height + trunk, crown.width + gap + board.width] as const;
                const above = [beside[0] + crown.height + trunk + gap, 0, Math.max(crown.width, board.width)] as const;
                const [a, b, wide] = isBeside ? beside : above;
                const isHigh = Math.max(a, b) <= height + 1 && wide <= width + 1;
                const isBig = face >= (height < 400 ? 30 : height < 560 ? 38 : 46) && (words === 0 || (word.height >= 40 && word.width >= 70));
                if (!isHigh || !isBig) bad.push(`${width}x${height} ${kind} ${size} ${words} words x${scale}: face ${Math.round(face)}, word ${word.width}x${word.height}, needs ${Math.round(wide)}x${Math.round(Math.max(a, b))}`);
              }
    expect([...new Set(bad)].slice(0, 30)).toEqual([]);
  });
  it('writes names that can be read on a phone', () => {
    const { face, label } = growTree({ x: new Map(), row: new Map(), cols: 4, rows: 3, unions: [] }, { width: 350, height: 380 });
    expect(face).toBeGreaterThan(70);
    expect(label).toBe(22);
  });
});
