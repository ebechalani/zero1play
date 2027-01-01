import { createRng, LANGS, stripTashkeel, type Difficulty, type Lang, type Rules } from '@zero1/core';
import { ordersIn, unvowelledWords } from '@zero1/i18n';
import { describe, expect, it } from 'vitest';
import { deal, mayFollow, nextOf, restOf, writeNumber } from './deal.ts';
import { HISTORY_LINES } from './history.ts';
import { STORY_LINES } from './lines.ts';
import { ALPHABETS, order, wordsOf, type OrderRound } from './logic.ts';
import { intoRows, linesOf, planRow, planWords } from './plan.ts';
import { sceneOf } from './scenes/index.ts';
import { SENTENCES } from './sentences.ts';
import { HISTORIES, picturesOf, SENTENCES_PER_LEVEL, STORIES } from './tales.ts';
import { lineOf } from './tell.ts';
import { brightOf } from './useHint.ts';
import { WORDS } from './words.ts';

const LEVELS = [1, 2, 3] as const;
const seeds = Array.from({ length: 60 }, (_, i) => i + 1);

interface Play {
  seed: number;
  difficulty?: Difficulty;
  lang?: Lang;
  rules?: Partial<Rules>;
}
const game = (config: object, { seed, difficulty = 1, lang = 'en', rules }: Play): OrderRound[] =>
  order.plan(order.schema.parse(config), { lang, rng: createRng(seed), rules: { shuffle: true, rounds: null, ...rules }, difficulty } as never);
/** The numbers of a train, whatever its direction, from small to large. */
const numbers = (round: OrderRound) => (round.mode === 'numbers' ? [...round.values].sort((a, b) => a - b) : []);
const isRising = (values: readonly number[]) => values.every((value, i) => i === 0 || value > values[i - 1]);

describe('numbers', () => {
  const kinds = ['whole', 'negative', 'decimal'] as const;
  it.each(kinds.flatMap((kind) => LEVELS.map((level) => [kind, level] as const)))('are different and in order: %s, level %i', (kind, difficulty) => {
    for (const seed of seeds) {
      for (const round of game({ mode: 'numbers', kind }, { seed, difficulty })) {
        if (round.mode !== 'numbers') throw new Error('not a train');
        const { max } = order.schema.parse({}).levels[difficulty];
        expect(isRising(round.down ? [...round.values].reverse() : round.values), String(round.values)).toBe(true);
        for (const value of round.values) {
          expect(Math.abs(value)).toBeLessThanOrEqual(kind === 'decimal' ? max / 10 : max);
          expect(String(value).split('.')[1]?.length ?? 0).toBeLessThanOrEqual(kind === 'decimal' ? 2 : 0);
          if (kind !== 'negative') expect(value).toBeGreaterThanOrEqual(kind === 'decimal' ? 0 : 1);
        }
      }
    }
  });
  it('grow harder: first 1 to 4, then neighbours, then numbers with gaps', () => {
    for (const seed of seeds) {
      const rounds = game({}, { seed });
      expect(numbers(rounds[0])).toEqual([1, 2, 3, 4]);
      const second = numbers(rounds[1]);
      expect(second.at(-1)! - second[0]).toBe(3);
      expect(rounds.map(({ given }) => given)).toEqual([1, 0, 0, 0]);
    }
    const gaps = seeds.map((seed) => numbers(game({}, { seed }).at(-1)!)).filter((row) => row.at(-1)! - row[0] > 3);
    expect(gaps.length).toBeGreaterThan(seeds.length * 0.8);
  });
  it('are easily mixed up at the end of level 2, and some of them are below zero when that is wanted', () => {
    for (const seed of seeds) {
      const last = numbers(game({}, { seed, difficulty: 2 }).at(-1)!);
      expect(last).toHaveLength(6);
      expect(new Set(last.flatMap((value) => [...String(value)])).size).toBeLessThanOrEqual(3);
      for (const difficulty of LEVELS) expect(numbers(game({ kind: 'negative' }, { seed, difficulty }).at(-1)!).filter((value) => value < 0).length).toBeGreaterThan(1);
    }
  });
  it('go down in every second round of level 3', () => {
    expect(game({}, { seed: 3, difficulty: 3 }).map((round) => round.mode === 'numbers' && round.down)).toEqual([false, true, false, true, false]);
  });
  it('fill the longest train even when there are hardly enough of them', () => {
    const levels = { 1: { count: 8, max: 10, rounds: 6 } };
    for (const kind of kinds) for (const seed of seeds) for (const round of game({ kind, levels }, { seed })) expect(new Set(numbers(round)).size).toBe(8);
  });
  it('are written as in the language', () => {
    expect(writeNumber(-3.5, 'en', 'western')).toBe('−3.5');
    expect(writeNumber(3.05, 'fr', 'western')).toBe('3,05');
    expect(writeNumber(-27.4, 'ar', 'arabic')).toBe('−٢٧٫٤');
  });
});

describe('letters', () => {
  it.each(LANGS)('follow the alphabet: %s', (lang) => {
    for (const seed of seeds) {
      const [first, ...others] = game({ mode: 'letters' }, { seed, lang });
      expect(first.mode === 'letters' && first.values.join('').toLowerCase()).toBe(ALPHABETS[lang].slice(0, 4).join(''));
      for (const round of [...others, ...game({ mode: 'letters', small: true }, { seed, lang, difficulty: 2 })]) {
        if (round.mode !== 'letters') throw new Error('not letters');
        expect(isRising(round.values.map((letter) => ALPHABETS[lang].indexOf(letter.toLowerCase())))).toBe(true);
      }
    }
  });
  it.each(LANGS)('stand at the beginning of words, each of them once: %s', (lang) => {
    const alphabet = ALPHABETS[lang];
    const places = WORDS[lang].map((word) => alphabet.indexOf(stripTashkeel(word).normalize('NFD')[0].replace('أ', 'ا')));
    expect(places).not.toContain(-1);
    expect(isRising(places)).toBe(true);
    for (const seed of seeds) {
      const [round] = game({ mode: 'letters' }, { seed, lang, difficulty: 3 });
      const { cards } = deal(round, lang, 'western');
      expect(cards).toHaveLength(7);
      expect(isRising(cards.map(({ text }) => WORDS[lang].indexOf(text)))).toBe(true);
    }
  });
});

describe('sentences', () => {
  const LENGTH = { 1: [3, 4], 2: [5, 6], 3: [7, 9] };
  it.each(LANGS.flatMap((lang) => LEVELS.map((level) => [lang, level] as const)))('are of the right length: %s, level %i', (lang, level) => {
    const sentences = SENTENCES[lang][level];
    expect(sentences).toHaveLength(SENTENCES_PER_LEVEL);
    expect(new Set(sentences.map(([first]) => first)).size).toBe(SENTENCES_PER_LEVEL);
    for (const orders of sentences) {
      for (const sentence of orders) {
        expect(wordsOf(sentence).length, sentence).toBeGreaterThanOrEqual(LENGTH[level][0]);
        expect(wordsOf(sentence).length, sentence).toBeLessThanOrEqual(LENGTH[level][1]);
        expect(sentence.endsWith('.'), sentence).toBe(true);
        expect(sentence).not.toMatch(/['"{}|]/);
        // The same words, so that every order can be laid with the cards.
        expect([...wordsOf(sentence)].sort()).toEqual([...wordsOf(orders[0])].sort());
      }
      expect(new Set(orders).size).toBe(orders.length);
    }
  });
  it('have all vowel marks in Arabic', () => {
    for (const level of LEVELS) for (const [sentence] of SENTENCES.ar[level]) expect(unvowelledWords(sentence), sentence).toEqual([]);
  });
  it('accept every right order, word by word, and nothing else', () => {
    for (const lang of LANGS) {
      for (const level of LEVELS) {
        SENTENCES[lang][level].forEach((orders, index) => {
          const dealt = deal({ mode: 'sentence', level, index, seed: 5, given: 0 }, lang, 'western');
          for (const sentence of orders) {
            const row: number[] = [];
            for (const word of wordsOf(sentence)) {
              const card = dealt.cards.findIndex(({ text }, i) => text === word && !row.includes(i));
              expect(mayFollow(dealt, row, card), `${row.map((i) => dealt.cards[i].text)} + ${word}`).toBe(true);
              row.push(card);
            }
          }
          const last = dealt.cards.length - 1;
          expect(mayFollow(dealt, [], last), 'the word with the full stop').toBe(false);
        });
      }
    }
  });
  it('let equal words take each other’s place', () => {
    const dealt = deal({ mode: 'sentence', own: 'The cat and the dog and me.', seed: 1, given: 0 }, 'en', 'western');
    expect(mayFollow(dealt, [0, 1], 2)).toBe(true);
    expect(mayFollow(dealt, [0, 1], 5)).toBe(true);
  });
  it('can be those of the teacher, as long as they can be played', () => {
    const own = { en: ['One two.', 'My cat is called Milo.'] };
    expect(game({ mode: 'sentence', own }, { seed: 1 }).every((round) => round.mode === 'sentence' && 'own' in round && round.own === 'My cat is called Milo.')).toBe(true);
    expect(order.validate(order.schema.parse({ mode: 'sentence', own }), { lang: 'en' } as never)).toHaveLength(1);
    expect(order.validate(order.schema.parse({ mode: 'sentence', own }), { lang: 'fr' } as never)).toHaveLength(0);
  });
});

describe('stories', () => {
  const tales = [...STORIES, ...HISTORIES];
  it('have a picture and a sentence for every step, and none too many', () => {
    const lines = { ...STORY_LINES, ...HISTORY_LINES };
    expect(Object.keys(lines)).toHaveLength(tales.reduce((sum, { pictures }) => sum + pictures.length, 0));
    for (const { id, pictures } of tales) {
      expect([...pictures].sort()).toEqual(pictures.map((_, i) => i));
      const drawings = pictures.map((picture) => sceneOf(id, picture).replaceAll(`order-${id}-${picture}`, ''));
      expect(new Set(drawings).size, id).toBe(pictures.length);
      for (const picture of pictures) {
        const { en, fr, ar } = lineOf(id, picture);
        for (const line of [en, fr, ar]) expect(line, `${id} ${picture}`).toMatch(/[.!?؟]$/);
        expect(unvowelledWords(ar), ar).toEqual([]);
        expect(ordersIn(ar), ar).toEqual([]);
      }
    }
  });
  it('are told in the order of time, however long they are', () => {
    for (const { id } of tales) for (const count of [3, 4, 5, 6, 8]) expect(isRising(picturesOf(id, count))).toBe(true);
    for (const { years, pictures } of HISTORIES) {
      expect(years).toHaveLength(pictures.length);
      expect(isRising(years.map((year) => year ?? -10_000))).toBe(true);
    }
  });
  it('come from the easiest to the hardest, and long ones have enough to tell', () => {
    for (const seed of seeds) {
      const levels = { 3: { count: 6, rounds: 3 } };
      const rounds = game({ mode: 'story', levels }, { seed, difficulty: 3 });
      expect(isRising(rounds.map((round) => STORIES.findIndex(({ id }) => round.mode === 'story' && id === round.id)))).toBe(true);
      for (const round of rounds) expect(deal(round, 'en', 'western').cards.length).toBeGreaterThanOrEqual(5);
    }
  });
  it('are all told when a teacher has chosen them, short ones too', () => {
    const levels = { 3: { count: 6, rounds: 2 } };
    const rounds = game({ mode: 'story', stories: ['apple', 'cake'], levels }, { seed: 2, difficulty: 3 });
    expect(rounds.map((round) => round.mode === 'story' && round.id)).toEqual(['apple', 'cake']);
  });
  it('keep the order of a teacher', () => {
    const histories = ['space', 'braille'];
    const rounds = game({ mode: 'history', histories }, { seed: 4, rules: { shuffle: false, rounds: 3 } });
    expect(rounds.map((round) => round.mode === 'history' && round.id)).toEqual(['space', 'braille', 'space']);
  });
});

describe('the friend', () => {
  const said = (config: object, difficulty: Difficulty, round?: OrderRound) => order.instructions(order.schema.parse(config), difficulty, round).en ?? '';
  it('says in every round in which direction the train goes', () => {
    const down = { mode: 'numbers', levels: { 1: { down: 'down' } } };
    expect(said(down, 1, game(down, { seed: 1 })[0])).toContain('from large to small');
    for (const difficulty of LEVELS)
      for (const round of game({}, { seed: 3, difficulty })) expect(said({}, difficulty, round)).toContain(round.mode === 'numbers' && round.down ? 'from large to small' : 'from small to large');
  });
  it('speaks of letters, and then of words', () => {
    expect(LEVELS.map((level) => /letters as|words by/.exec(said({ mode: 'letters' }, level))?.[0])).toEqual(['letters as', 'letters as', 'words by']);
  });
});

describe('help', () => {
  it('leaves fewer bright cards than there are, as long as there is a choice', () => {
    for (const left of [3, 4, 5, 8]) expect(brightOf(left)).toBeLessThan(left);
    expect([1, 2].map(brightOf)).toEqual([2, 2]);
  });
  it('knows how every sentence ends, wherever a child began', () => {
    for (const lang of LANGS)
      for (const level of LEVELS)
        SENTENCES[lang][level].forEach((orders, index) => {
          const dealt = deal({ mode: 'sentence', level, index, seed: 5, given: 0 }, lang, 'western');
          const right = new Set(orders);
          for (const order of dealt.orders)
            for (let done = 0; done < order.length; done++) expect(right).toContain([...order.slice(0, done), ...restOf(dealt, order.slice(0, done))].map((card) => dealt.cards[card].text).join(' '));
        });
  });
});

describe('the table', () => {
  const configs = [{}, { mode: 'letters' }, { mode: 'sentence' }, { mode: 'story' }, { mode: 'history' }];
  it.each(LANGS)('holds every card once, never in the right order, and always one that comes next: %s', (lang) => {
    for (const config of configs) {
      for (const difficulty of LEVELS) {
        for (const seed of seeds.slice(0, 25)) {
          for (const round of game(config, { seed, difficulty, lang })) {
            const dealt = deal(round, lang, 'western');
            const cards = dealt.cards.map((_, i) => i);
            expect([...dealt.tray].sort((a, b) => a - b)).toEqual(cards.slice(round.given));
            for (const right of dealt.orders) expect(dealt.tray).not.toEqual(right.slice(round.given));
            const row = cards.slice(0, round.given);
            while (row.length < cards.length) row.push(nextOf(dealt, row));
            expect(row).not.toContain(-1);
            expect(deal(round, lang, 'western')).toEqual(dealt);
          }
        }
      }
    }
  });
});

describe('the room', () => {
  const rooms = [[316, 356], [350, 480], [560, 226], [900, 540], [1480, 860]] as const;
  it.each(rooms)('of %i × %i is enough for every row', (width, height) => {
    for (const count of [3, 4, 5, 6, 7, 8]) {
      for (const wish of [{ width: 1, gap: 0.3, extra: 0.52, head: 1.55 }, { width: 2.6, gap: 0.2, extra: 0.62, head: 1.35 }, { width: 1.3, gap: 0.16, extra: 0.34, head: 0 }]) {
        const plan = planRow({ width, height }, { count, max: 200, between: 10, ...wish });
        expect(plan.rows.reduce((sum, share) => sum + share)).toBe(count);
        expect(plan.table.reduce((sum, share) => sum + share)).toBe(count);
        expect(intoRows([...'abcdefgh'].slice(0, count), plan.rows).flat()).toHaveLength(count);
        const pitch = plan.width + wish.gap * plan.height;
        plan.rows.forEach((share, i) => expect(share * pitch + (i === 0 ? wish.head * plan.height : 0)).toBeLessThanOrEqual(width + 0.5));
        expect(plan.rows.length * (1 + wish.extra) * plan.height + plan.table.length * plan.height * 1.16 + 10).toBeLessThanOrEqual(height + 0.5);
      }
    }
  });
  it('makes words as big as they can be', () => {
    expect(linesOf([50, 50, 50], 110, 5)).toBe(2);
    const words = [2, 1.5, 3, 2, 4, 2.5];
    const big = planWords({ width: 1000, height: 600 }, words, { min: 17, max: 46 });
    const small = planWords({ width: 340, height: 460 }, words, { min: 17, max: 46 });
    expect(big.letters).toBe(46);
    expect(small.letters).toBeLessThan(46);
    expect(small.letters).toBeGreaterThan(20);
  });
});

it('takes what we do before "we" in every Arabic sentence', () => {
  for (const level of [1, 2, 3] as const)
    SENTENCES.ar[level].forEach((orders, index) => {
      const we = orders.find((order) => order.startsWith('نَحْنُ '));
      if (!we) return;
      const [who, does, ...rest] = wordsOf(we);
      const cards = deal({ mode: 'sentence', level, index, seed: 1, given: 0 }, 'ar', 'western');
      const row = [does, who, ...rest].map((word) => cards.cards.findIndex(({ text }) => text === word));
      row.forEach((card, at) => expect(mayFollow(cards, row.slice(0, at), card), `${does} ${who}: word ${at + 1}`).toBe(true));
    });
});
