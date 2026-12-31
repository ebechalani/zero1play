// The best flight since the app was opened. It is kept nowhere else: a child on this device may be another one tomorrow.
import type { Difficulty } from '@zero1/core';
import type { SumsConfig } from './logic.ts';

/** When each stage was reached, in seconds. */
export type Flight = readonly number[];

const flights = new Map<string, Flight>();

/** Only flights with the same kind of sums can be compared. */
export const bestKey = ({ signs, levels }: SumsConfig, difficulty: Difficulty) => JSON.stringify([signs, difficulty, levels[difficulty]]);
export const bestFlight = (key: string): Flight | null => flights.get(key) ?? null;
export function keepFlight(key: string, flight: Flight) {
  const before = flights.get(key);
  if (!before || flight.at(-1)! < before.at(-1)!) flights.set(key, [...flight]);
}
