import { bells } from './bells.ts';
import type { Sound } from './define.ts';
import { instruments } from './instruments.ts';
import { machines } from './machines.ts';
import { nature } from './nature.ts';
import { vehicles } from './vehicles.ts';

/**
 * Everything that has a voice. Left out on purpose:
 * - the fire truck: its siren cannot be told from the one of the ambulance, and in some countries
 *   children know them the other way round. A guessing game only shows pictures that have a sound,
 *   so with one siren it stays fair.
 * - the boat: its picture has a sail, so a horn would be wrong, and lapping water could be anything.
 * - the printer, and most animals: nothing built from formulas was convincing enough.
 */
export const SOUNDS: readonly Sound[] = [...instruments, ...bells, ...vehicles, ...nature, ...machines];
