import type { Samples } from './tone.ts';

export interface Stereo {
  left: Samples;
  right: Samples;
}

/** Eight paths a sound can take between the walls, in seconds. Unrelated lengths, so the echoes never pile up. */
const PATHS = [0.0297, 0.0371, 0.0411, 0.0437, 0.0533, 0.0599, 0.0679, 0.0731];

/** Listens to `input` between two positions and adds what the walls answer, `delay` samples later. */
export type Room = (input: Samples, sound: Stereo, from: number, to: number, delay: number) => void;

/**
 * A friendly room: eight echoes that feed each other, lose 60 dB in `seconds`
 * and become duller on the way. It remembers what is still in the air, so a long
 * sound can be handed over in portions. Positions must be even, because the room
 * works at half the sample rate: nobody can hear the difference in something so dull.
 */
export function createRoom(rate: number, seconds: number): Room {
  const half = rate / 2;
  const lengths = Int32Array.from(PATHS, (path) => Math.round(path * half));
  const keep = Float64Array.from(PATHS, (path) => 10 ** ((-3 * path) / seconds));
  const size = 2 ** Math.ceil(Math.log2(Math.max(...lengths) + 1));
  const memory = new Float32Array(size * 8);
  const dull = new Float64Array(8);
  /** Longer rooms collect more sound. This keeps them equally loud. */
  const level = Math.sqrt(1 - keep[4] ** 2);
  const softness = 1 - Math.exp((-2 * Math.PI * 3200) / half);
  const rumble = 1 - Math.exp((-2 * Math.PI * 220) / half);
  const state = { clock: 0, low: 0, left: 0, right: 0 };

  return (input, { left, right }, from, to, delay) => {
    let { clock, low, left: lastLeft, right: lastRight } = state;
    for (let i = from; i < to; i += 2, clock++) {
      const near = (input[i] + input[i + 1]) / 2;
      low += rumble * (near - low);
      const dry = near - low;
      let sum = 0;
      for (let k = 0; k < 8; k++) {
        const value = dull[k] + softness * (memory[k * size + ((clock - lengths[k]) & (size - 1))] * keep[k] - dull[k]);
        dull[k] = value;
        sum += value;
      }
      // Every wall passes on what it hears from all the others, without adding or losing energy.
      const shared = sum * 0.25;
      const slot = clock & (size - 1);
      for (let k = 0; k < 8; k++) memory[k * size + slot] = dull[k] - shared + (k & 2 ? -dry : dry);
      const newLeft = (dull[0] + dull[3] - dull[5] - dull[6]) * level;
      const newRight = (dull[1] + dull[2] - dull[4] - dull[7]) * level;
      const at = i + delay;
      left[at] += (lastLeft + newLeft) / 2;
      left[at + 1] += newLeft;
      right[at] += (lastRight + newRight) / 2;
      right[at + 1] += newRight;
      lastLeft = newLeft;
      lastRight = newRight;
    }
    Object.assign(state, { clock, low, left: lastLeft, right: lastRight });
  };
}
