// Which questions can be asked about the things that were visited. Every one of them has exactly one
// right answer among its choices, and nothing is asked that the visit did not tell.
import { hasText, type Lang, type Resource, type Rng } from '@zero1/core';
import { distractors } from '../kit/pictures.ts';
import { CALLS, INSTRUMENTS, isPlanet, PLANETS, soundAlike, TOLD, type InstrumentId } from './pools.ts';

export type AskType =
  /** "Where is the cow?" */
  | 'name'
  /** "Who says moo?" in words, or with a recording. */
  | 'call'
  | 'sound'
  /** "Who lives in the sea?" */
  | 'fact'
  /** Something that is true for one of all planets, and the neighbour of a planet. */
  | 'riddle'
  | 'after'
  /** Which instrument do you hear, and where does it come from? */
  | 'hear'
  | 'place'
  /** See it, and find its written name. */
  | 'read';

export interface Ask {
  type: AskType;
  answer: string;
  choices: string[];
  /** The answers are written words instead of pictures. */
  written: boolean;
  /** `habitat:sea` for a fact, a planet for its neighbour. */
  about?: string;
  /** Asked in the second language. */
  foreign?: boolean;
}

export interface Candidate extends Omit<Ask, 'choices' | 'written'> {
  /** What may stand beside the answer. */
  others: string[];
  /** A picture could be recognised by its name alone, so the answers have to be pictures or have to be words. */
  only?: 'pictures' | 'words';
}

/** Fewer than this would be no question. */
const FEWEST = 2;

export function askable(candidates: Candidate[]): Candidate[] {
  return candidates.filter(({ others }) => others.length >= FEWEST - 1);
}

export const factOf = (resource: Resource | undefined, fact: string): string | undefined => resource?.attributes[fact];

/** Animals of all kinds walk and swim, not only those of whom the library says it first. The cards tell it, and nobody is asked. */
const UNASKED = ['movement:walk', 'movement:swim'];
/** What could be right as well: cats and bees live on many a farm, and cakes are made from grain, too. */
const CLOSE: Record<string, readonly string[]> = { 'habitat:farm': ['home', 'garden'], 'food-group:grain': ['sweet'], 'food-group:dairy': ['sweet'] };

/** Questions about one fact: whoever has another value is certainly wrong, and whoever has none or one that is close stays away. */
export function aboutFact(things: Resource[], fact: string): Candidate[] {
  const known = things.filter((thing) => factOf(thing, fact) !== undefined);
  return askable(
    known.flatMap((thing) => {
      const value = factOf(thing, fact)!;
      const about = `${fact}:${value}`;
      if (UNASKED.includes(about)) return [];
      const others = known.filter((other) => ![value, ...(CLOSE[about] ?? [])].includes(factOf(other, fact)!)).map(({ id }) => id);
      return [{ type: 'fact' as const, answer: thing.id, about, others }];
    }),
  ).filter(({ others }) => others.length >= Math.min(2, things.length - 1));
}

/** The facts that lead to the best questions. Only these are told, so that a visit stays short. */
export function factsToTell(things: Resource[], most: number): string[] {
  const worth = (fact: string) => new Set(aboutFact(things, fact).map(({ about }) => about)).size;
  return TOLD.filter((fact) => worth(fact) > 0)
    .toSorted((a, b) => worth(b) - worth(a))
    .slice(0, most);
}

export function aboutPictures(things: Resource[], tells: readonly string[]): Candidate[] {
  const ids = things.map(({ id }) => id);
  const voices = things.flatMap((thing): Candidate[] => {
    if (thing.sounds.length === 0 && !CALLS[thing.id]) return [];
    const others = ids.filter((id) => !soundAlike(id, thing.id));
    return [{ type: thing.sounds.length > 0 ? 'sound' : 'call', answer: thing.id, others }];
  });
  const names = things.map((thing): Candidate => ({ type: 'name', answer: thing.id, others: ids.filter((id) => id !== thing.id), only: 'pictures' }));
  return askable([...voices, ...tells.flatMap((fact) => aboutFact(things, fact)), ...names]);
}

export function aboutPlanets(things: readonly string[]): Candidate[] {
  // The Sun is bigger, hotter and nearer than every planet. It would only confuse the question.
  const planets = things.filter(isPlanet);
  const besides = (id: string) => planets.filter((other) => other !== id);
  return askable([
    ...things.map((id): Candidate => ({ type: 'riddle', answer: id, others: besides(id) })),
    ...PLANETS.slice(1).flatMap((id, i): Candidate[] => {
      const before = PLANETS[i];
      return things.includes(id) && things.includes(before) ? [{ type: 'after', answer: id, about: before, others: besides(id).filter((other) => other !== before) }] : [];
    }),
    ...things.map((id): Candidate => ({ type: 'name', answer: id, others: things.filter((other) => other !== id), only: 'pictures' })),
  ]);
}

export function aboutMusic(things: readonly string[]): Candidate[] {
  const differ = (id: string, trait: 'voice' | 'area') => things.filter((other) => INSTRUMENTS[other as InstrumentId][trait] !== INSTRUMENTS[id as InstrumentId][trait]);
  return askable([
    ...things.map((id): Candidate => ({ type: 'hear', answer: id, others: differ(id, 'voice') })),
    ...things.map((id): Candidate => ({ type: 'place', answer: id, others: differ(id, 'area') })),
    ...things.map((id): Candidate => ({ type: 'name', answer: id, others: things.filter((other) => other !== id), only: 'pictures' })),
  ]);
}

/** Things with a name: hear it and find the picture, or see the picture and find the word. */
export function aboutNames(things: readonly string[], foreignName: (id: string) => string = () => ''): Candidate[] {
  return askable(
    things.flatMap((id): Candidate[] => {
      const others = things.filter((other) => other !== id);
      const both: Candidate[] = [
        { type: 'name', answer: id, others, only: 'pictures' },
        { type: 'read', answer: id, others, only: 'words' },
      ];
      if (!foreignName(id)) return both;
      // Two things can have one name in the other language.
      const strangers = others.filter((other) => foreignName(other) && foreignName(other) !== foreignName(id));
      return [...both, ...both.map((ask) => ({ ...ask, foreign: true, others: strangers }))];
    }),
  );
}

export interface Wishes {
  count: number;
  choices: number;
  answers: 'pictures' | 'both' | 'words';
}

/**
 * Takes turns between the kinds of questions, and between the things. Nothing is asked twice before
 * everything was asked once.
 */
export function drawAsks(rng: Rng, candidates: Candidate[], { count, choices, answers }: Wishes, neighbours?: (ask: Candidate, count: number) => string[]): Ask[] {
  const usable = candidates.filter(({ only }) => !only || answers === 'both' || only === answers);
  const pool = usable.length > 0 ? usable : candidates;
  const kindOf = ({ type, foreign }: Candidate) => `${type}${foreign ? '+' : ''}`;
  const kinds = rng.shuffle([...new Set(pool.map(kindOf))]);
  const asked = new Set<Candidate>();
  const answered: string[] = [];
  const asks: Ask[] = [];
  while (asks.length < count && pool.length > 0) {
    if (asked.size === pool.length) asked.clear();
    const kind = kinds.shift()!;
    kinds.push(kind);
    const open = pool.filter((ask) => kindOf(ask) === kind && !asked.has(ask));
    if (open.length === 0) continue;
    const seldom = Math.min(...open.map(({ answer }) => answered.filter((id) => id === answer).length));
    const next = rng.pick(open.filter(({ answer }) => answered.filter((id) => id === answer).length === seldom));
    // The same question with another right answer, such as "Who has four legs?", is the same question all the same.
    for (const ask of pool) if (kindOf(ask) === kind && (ask === next || (ask.about !== undefined && ask.about === next.about))) asked.add(ask);
    answered.push(next.answer);
    const written = next.only ? next.only === 'words' : answers === 'words' || (answers === 'both' && asks.length % 2 === 1);
    const others = neighbours?.(next, choices - 1) ?? rng.sample(next.others, choices - 1);
    const { type, answer, about, foreign } = next;
    asks.push({ type, answer, choices: rng.shuffle([answer, ...others]), written, ...(about ? { about } : {}), ...(foreign ? { foreign } : {}) });
  }
  return asks;
}

/** Wrong pictures that are close to the right one, which is harder. */
export const similarTo = (rng: Rng, things: Resource[], lang: Lang) => ({ answer, others }: Candidate, count: number) =>
  distractors(rng, things.find(({ id }) => id === answer)!, things.filter(({ id }) => others.includes(id)), count, { lang, similar: true }).map(({ id }) => id);

/** What this is called in one language, or nothing. */
export const nameIn = (resource: Resource | undefined, lang: Lang) => (resource && hasText(resource.name, lang) ? resource.name[lang]! : '');
