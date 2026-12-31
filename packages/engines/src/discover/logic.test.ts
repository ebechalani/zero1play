import { createRng, type Difficulty, type PlanContext, type Resource } from '@zero1/core';
import { CATALOG } from '@zero1/content';
import { ATTRIBUTE_VALUES } from '@zero1/content/ids.ts';
import { CORE_RESOURCES } from '@zero1/content/resources/index.ts';
import { phraseProblems } from '@zero1/i18n/check.ts';
import { ordersIn } from '@zero1/i18n/orders.ts';
import { unvowelledWords } from '@zero1/i18n/vowels.ts';
import { describe, expect, it } from 'vitest';
import { askOf, KNOWN_FACTS, tellOf } from './facts.ts';
import { discover, type AskRound, type DiscoverConfig, type DiscoverRound } from './logic.ts';
import { HOMES, MUSIC_WORDS } from './orchestra.ts';
import { PAINT_WORDS } from './paints.ts';
import { CALLS, COLOUR_IDS, COLOURS, INSTRUMENT_IDS, INSTRUMENTS, isPlanet, PLANETS, rankOf, SKY, soundAlike, TOLD, type InstrumentId, type Topic } from './pools.ts';
import { SKY_WORDS, WIDTHS } from './sky.ts';
import { S } from './strings.ts';

const LEVELS: Difficulty[] = [1, 2, 3];
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const LIBRARY = new Map(CORE_RESOURCES.map((seed) => [seed.id, { ...seed, image: null, sounds: [] } as unknown as Resource]));
const ANIMALS = CORE_RESOURCES.filter(({ kind }) => kind === 'animal').map(({ id }) => id);
const OBJECTS = ['apple', 'lemon', 'carrot', 'cheese', 'bread', 'cake', 'car', 'bicycle', 'boat', 'airplane', 'rocket', 'train'];

const context = (difficulty: Difficulty, seed: number, rules: Partial<PlanContext['rules']> = {}, lang: PlanContext['lang'] = 'en'): PlanContext => ({
  lang, numerals: 'western', difficulty, rng: createRng(seed), catalog: CATALOG, resource: (id) => LIBRARY.get(id),
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
});
const config = (topic: Topic, more: Partial<DiscoverConfig> = {}) => discover.schema.parse({ topic, items: topic === 'pictures' ? ANIMALS : topic === 'words' ? OBJECTS : [], ...more });
const every = (topic: Topic, more: Partial<DiscoverConfig> = {}, rules = {}): DiscoverRound[][] =>
  LEVELS.flatMap((level) => SEEDS.map((seed) => discover.plan(config(topic, more), context(level, seed, rules))));
const asksOf = (rounds: DiscoverRound[]) => rounds.filter((round): round is AskRound => round.kind === 'ask');
const visitOf = ([look]: DiscoverRound[]) => (look.kind === 'look' ? look : null)!;

describe.each(['pictures', 'planets', 'music', 'colours', 'words'] as Topic[])('%s', (topic) => {
  it('begins with one visit, and only asks about what was visited there', () => {
    for (const rounds of every(topic)) {
      const { things } = visitOf(rounds);
      expect(new Set(things).size).toBe(things.length);
      expect(rounds.slice(1).every(({ kind }) => kind !== 'look')).toBe(true);
      expect(asksOf(rounds).length).toBeGreaterThan(1);
      for (const { answer, choices } of asksOf(rounds)) {
        expect(choices.filter((id) => id === answer)).toHaveLength(1);
        expect(new Set(choices).size).toBe(choices.length);
        expect(choices.length).toBeGreaterThanOrEqual(2);
        expect(choices.length).toBeLessThanOrEqual(6);
        for (const id of choices) expect(things).toContain(id);
      }
    }
  });
  it('has as many rounds as a teacher wants, also many more than there are questions', () => {
    for (const rounds of [1, 2, 3, 20]) for (const plan of every(topic, {}, { rounds }).filter((_, i) => i % 10 === 0)) expect(plan).toHaveLength(rounds);
  });
  it('has more things on every level', () => {
    const [one, two, three] = LEVELS.map((level) => visitOf(discover.plan(config(topic), context(level, 3))).things.length);
    expect(one).toBe(5);
    expect(two).toBeGreaterThanOrEqual(8);
    expect(three).toBeGreaterThanOrEqual(10);
  });
  it('asks nothing twice in a usual game', () => {
    for (const rounds of every(topic)) {
      const questions = asksOf(rounds).map(({ type, about, answer }) => `${type} ${about ?? answer}`);
      expect(new Set(questions).size).toBe(questions.length);
    }
  });
});

describe('one right answer', () => {
  it('facts of the library: told before, true for the answer, and known to be wrong for all others', () => {
    let asked = 0;
    for (const items of [ANIMALS, OBJECTS]) {
      for (const rounds of every('pictures', { items })) {
        for (const { type, about, answer, choices } of asksOf(rounds).filter(({ type }) => type === 'fact')) {
          const [fact, value] = about!.split(':');
          asked++;
          expect(visitOf(rounds).tells).toContain(fact);
          expect(LIBRARY.get(answer)!.attributes[fact], type).toBe(value);
          for (const id of choices.filter((id) => id !== answer)) {
            expect(LIBRARY.get(id)!.attributes[fact]).toBeDefined();
            expect(LIBRARY.get(id)!.attributes[fact]).not.toBe(value);
          }
        }
      }
    }
    expect(asked).toBeGreaterThan(200);
  });
  it('facts: nobody is asked what is true for others as well', () => {
    const farm = ['cow', 'sheep', 'hen', 'horse', 'chick', 'duck', 'goat', 'rabbit', 'donkey', 'dog', 'cat', 'bee'];
    const facts = [farm, ANIMALS, OBJECTS].flatMap((items) => every('pictures', { items })).flatMap(asksOf).filter(({ type }) => type === 'fact');
    expect(facts.filter(({ about }) => about === 'movement:walk' || about === 'movement:swim')).toEqual([]);
    const onFarms = facts.filter(({ about }) => about === 'habitat:farm');
    // Cats, dogs and bees live on farms, too.
    for (const { choices } of onFarms) expect(choices.filter((id) => ['dog', 'cat', 'bee'].includes(id))).toEqual([]);
    expect(onFarms.length).toBeGreaterThan(0);
  });
  it('calls: nobody else sounds alike', () => {
    for (const rounds of every('pictures')) {
      for (const { type, answer, choices } of asksOf(rounds)) if (type === 'call') expect(choices.filter((id) => soundAlike(id, answer))).toEqual([answer]);
    }
  });
  it('instruments: other voices when we listen, other countries when we ask for the place', () => {
    for (const rounds of every('music')) {
      for (const { type, answer, choices } of asksOf(rounds)) {
        const trait = type === 'hear' ? 'voice' : type === 'place' ? 'area' : null;
        if (trait) expect(choices.filter((id) => INSTRUMENTS[id as InstrumentId][trait] === INSTRUMENTS[answer as InstrumentId][trait])).toEqual([answer]);
      }
    }
  });
  it('planets: neighbours are real, and no star stands between planets', () => {
    for (const rounds of every('planets')) {
      for (const { type, about, answer, choices } of asksOf(rounds)) {
        if (type === 'name') continue;
        if (type === 'after') expect(PLANETS.indexOf(answer as never)).toBe(PLANETS.indexOf(about as never) + 1);
        expect(choices.filter((id) => id !== answer).every(isPlanet)).toBe(true);
      }
      for (const round of rounds) {
        if (round.kind !== 'order') continue;
        const places = round.things.map((id) => PLANETS.indexOf(id as never));
        expect(places).toEqual(places.toSorted((a, b) => a - b));
        // No planet is missing between two others.
        if (visitOf(rounds).things.length >= 9) expect(places.at(-1)! - places[0]).toBe(places.length - 1);
        expect(round.tray.toSorted()).toEqual(round.things.toSorted());
        expect(round.tray).not.toEqual(round.things);
      }
    }
  });
  it('planets: the places in the row have their true numbers', () => {
    expect([...PLANETS].map(rankOf)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
  it('two languages: asks in both, and only where both have a word', () => {
    const foreign = every('words', { second: 'fr' }).flatMap(asksOf).filter((round) => round.foreign);
    expect(foreign.length).toBeGreaterThan(50);
    expect(discover.plan(config('words', { second: 'en' }), context(3, 1)).some((round) => round.kind === 'ask' && round.foreign)).toBe(false);
  });
  it('keeps the order of a teacher', () => {
    expect(visitOf(discover.plan(config('words'), context(1, 9, { shuffle: false }))).things).toEqual(OBJECTS.slice(0, 5));
  });
});

/** Distance in a room where equal steps look equally big (OKLab). */
function distance(one: string, other: string): number {
  const lab = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    const [l, m, s] = [0.4122 * r + 0.5363 * g + 0.0514 * b, 0.2119 * r + 0.6807 * g + 0.1074 * b, 0.0883 * r + 0.2817 * g + 0.63 * b].map(Math.cbrt);
    return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
  };
  const [a, b] = [lab(one), lab(other)];
  return Math.hypot(...a.map((value, i) => value - b[i]));
}

describe('what we say', () => {
  it('has words for every fact that is told, and nothing else', () => {
    for (const fact of TOLD) {
      for (const value of ATTRIBUTE_VALUES[fact]) {
        for (const { needsColour } of [tellOf(`${fact}:${value}`), askOf(`${fact}:${value}`, true)]) expect(needsColour, `${fact}:${value}`).toBe(fact === 'color');
      }
    }
    for (const key of KNOWN_FACTS.tells) expect(KNOWN_FACTS.asks).toContain(key);
  });
  it('is right in three languages', () => {
    const phrases = [S, SKY_WORDS, MUSIC_WORDS, PAINT_WORDS].flatMap((table) => Object.values(table));
    expect(phrases.flatMap((phrase) => phraseProblems(phrase).map((problem) => `${phrase.id}: ${problem}`))).toEqual([]);
    expect(phrases.filter(({ en, fr }) => /['`]/.test(en + fr)).map(({ id }) => id)).toEqual([]);
    const calls = Object.values(CALLS).map(({ ar }) => ar!);
    expect(calls.flatMap((call) => [...unvowelledWords(call), ...ordersIn(call)])).toEqual([]);
  });
  it('knows every thing that can be drawn', () => {
    for (const id of SKY) for (const part of ['', 'Size', 'Fact', 'Ask'] as const) expect(SKY_WORDS[`${id}${part}`]).toBeDefined();
    for (const id of INSTRUMENT_IDS) for (const part of ['', 'Place', 'Fact'] as const) expect(MUSIC_WORDS[`${id}${part}`]).toBeDefined();
    for (const id of COLOUR_IDS) for (const part of ['', 'Fact'] as const) expect(PAINT_WORDS[`${id}${part}`]).toBeDefined();
    expect(Object.keys(HOMES).toSorted()).toEqual(INSTRUMENT_IDS.toSorted());
    expect(PLANETS.toSorted((a, b) => WIDTHS[b] - WIDTHS[a])).toEqual(['jupiter', 'saturn', 'uranus', 'neptune', 'earth', 'venus', 'mars', 'mercury']);
  });
  it('shows colours that can be told apart', () => {
    const near = COLOUR_IDS.flatMap((one, i) => COLOUR_IDS.slice(i + 1).map((other) => [one, other, distance(COLOURS[one], COLOURS[other])] as const)).filter(([, , far]) => far < 0.1);
    expect(near).toEqual([]);
  });
});
