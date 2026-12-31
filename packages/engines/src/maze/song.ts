import type { NoteOptions } from '@zero1/audio';
import type { Look } from './logic.ts';

/** Five notes that sound well in every order. */
const SCALE = [0, 2, 4, 7, 9];
const LOWEST = 60;
const VOICES: Record<Look, NoteOptions> = {
  hedge: { instrument: 'marimba', seconds: 0.25, volume: 0.45 },
  reef: { instrument: 'harp', seconds: 0.35, volume: 0.4 },
  blocks: { instrument: 'xylophone', seconds: 0.2, volume: 0.35 },
};

/** Every place has its own note: higher up on the screen is higher, and to the right as well. So every way is a little tune. */
export function noteOf(look: Look, right: number, up: number): [number, NoteOptions] {
  const step = (right + up * 2) % 14;
  return [LOWEST + 12 * Math.floor(step / SCALE.length) + SCALE[step % SCALE.length], VOICES[look]];
}
