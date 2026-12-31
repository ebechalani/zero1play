// Which vehicle stands where in a car park, and how it honks.
import { createRng, type Rng } from '@zero1/core';
import type { NoteOptions } from '@zero1/audio';
import type { Heading } from './chassis.ts';
import type { Jam } from './jam.ts';
import type { Model, PaintName } from './vehicles.ts';

export interface Look {
  model: Model;
  paint: PaintName;
  heading: Heading;
}
type Coat = Omit<Look, 'heading'>;

/** Every model comes with its first colour before anything comes with its second one. */
const CARS: Partial<Record<Model, PaintName[]>> = {
  smallCar: ['blue', 'yellow', 'purple'],
  beetle: ['leaf', 'yellow', 'sky'],
  cabrio: ['turquoise', 'purple', 'yellow'],
  pickup: ['sky', 'leaf', 'pink'],
  van: ['turquoise', 'blue', 'purple'],
  iceCream: ['pink', 'turquoise', 'sky'],
};
const LORRIES: Partial<Record<Model, PaintName[]>> = {
  bus: ['yellow', 'turquoise'],
  fireEngine: ['fire'],
  ballLorry: ['purple', 'leaf'],
  timberLorry: ['leaf', 'sky'],
  milkLorry: ['blue', 'pink'],
};

/** All coats in a mixed order, but no model twice before everybody was there. */
const queue = (rng: Rng, models: Partial<Record<Model, PaintName[]>>): Coat[] =>
  [0, 1, 2].flatMap((turn) => rng.shuffle(Object.entries(models) as [Model, PaintName[]][]).flatMap(([model, paints]) => (paints[turn] ? [{ model, paint: paints[turn] }] : [])));

/** The same car park always has the same vehicles, and no two of them look alike. */
export function dress(jam: Jam, seed: number): Look[] {
  const rng = createRng(seed + 1);
  const [cars, lorries] = [queue(rng, CARS), queue(rng, LORRIES)];
  return jam.vehicles.map(({ length, isAcross }, i): Look => {
    if (i === 0) return { model: 'taxi', paint: 'red', heading: 'right' };
    const waiting = length === 2 ? cars : lorries;
    // The fire engine is red, too. It only stands upright, so nobody takes it for the taxi.
    const next = waiting.findIndex(({ model }) => !isAcross || model !== 'fireEngine');
    const [coat] = waiting.splice(next, 1);
    return { ...coat, heading: rng.pick(isAcross ? (['left', 'right'] as const) : (['up', 'down'] as const)) };
  });
}

/** What a vehicle plays: notes, and the seconds between two of them. */
export interface Horn extends NoteOptions {
  notes: number[];
  every: number;
}
const beep = (...notes: number[]): Horn => ({ notes, every: 0.16, instrument: 'trumpet', seconds: 0.12, volume: 0.3 });
export const HORNS: Record<Model, Horn> = {
  taxi: beep(72, 72),
  smallCar: beep(67),
  beetle: beep(76, 79),
  cabrio: beep(74),
  pickup: beep(62),
  van: beep(64, 64),
  iceCream: { notes: [79, 76, 79, 84], every: 0.13, instrument: 'musicbox', seconds: 0.3, volume: 0.5 },
  bus: beep(55, 60),
  fireEngine: { ...beep(69, 74, 69, 74), every: 0.2, seconds: 0.18 },
  ballLorry: { notes: [72, 76, 79], every: 0.09, instrument: 'xylophone', seconds: 0.2, volume: 0.5 },
  timberLorry: beep(50, 50),
  milkLorry: beep(57, 53),
};
/** The taxi on its way home. */
export const HAPPY_HORN: Horn = { ...beep(67, 72, 76, 79), every: 0.14, volume: 0.42 };
