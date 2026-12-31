// What our own wagons carry. Every form comes in two looks, which differ in colour and in what is on it.
// None of them has the name of a picture in the library.
import type { Rng } from '@zero1/core';

export const FORMS = {
  tank: ['water', 'juice'],
  crane: ['yellow-crane', 'red-crane'],
  logs: ['brown-logs', 'white-logs'],
  coach: ['blue-coach', 'pink-coach'],
  heap: ['coal', 'sand'],
  animal: ['giraffe-wagon', 'elephant-wagon'],
  flowers: ['tulips', 'sunflowers'],
  circus: ['red-tent', 'blue-tent'],
  balloons: ['balloons', 'hearts'],
  sea: ['fish-tank', 'octopus-tank'],
} as const;
export type Load = (typeof FORMS)[keyof typeof FORMS][number];
export const LOADS: readonly Load[] = Object.values(FORMS).flat();

/** The other look of the same form. */
export function twinOf(load: Load): Load {
  const looks: readonly Load[] = Object.values(FORMS).find((looks) => (looks as readonly Load[]).includes(load))!;
  return looks.find((other) => other !== load)!;
}

/** The wagons of one train, and those that stand in the shed besides. `similar` puts twins into both. */
export function dealLoads(rng: Rng, { wagons, others, similar }: { wagons: number; others: number; similar: boolean }): { train: Load[]; others: Load[] } {
  const looks = rng.shuffle(Object.values(FORMS)).map((looks) => rng.pick(looks) as Load);
  // Other forms first. Twins only help out when all forms are in use.
  if (!similar) return { train: looks.slice(0, wagons), others: [...looks.slice(wagons), ...looks.map(twinOf)].slice(0, others) };
  // A long train has one pair of twins itself, so that the look alone does not tell its place.
  const twins = wagons > 4 ? [twinOf(looks[0])] : [];
  const train = rng.shuffle([...looks.slice(0, wagons - twins.length), ...twins]);
  const strangers = [...rng.shuffle(train).map(twinOf), ...looks.slice(wagons - twins.length)].filter((load) => !train.includes(load));
  return { train, others: strangers.slice(0, others) };
}
