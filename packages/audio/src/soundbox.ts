import { countingShift } from './counting.ts';
import { drawEffect, versionsOf } from './effects.ts';
import type { Stereo } from './synth/room.ts';
import { SAMPLE_RATE } from './synth/tone.ts';
import { SFX_NAMES, type SfxName } from './types.ts';
import { finish, inBackground, type Task } from './work.ts';

export function toBuffer({ left, right }: Stereo): AudioBuffer {
  const buffer = new AudioBuffer({ numberOfChannels: 2, length: left.length, sampleRate: SAMPLE_RATE });
  buffer.copyToChannel(left, 0);
  buffer.copyToChannel(right, 1);
  return buffer;
}

export interface Soundbox {
  /** The effect, ready to play. Picks another version than last time. */
  take(name: SfxName, shift?: number): AudioBuffer;
  /** Computes all effects in advance, a little at a time, so that every tap answers at once. */
  prepare(): void;
}

interface Item {
  name: SfxName;
  version: number;
  /** Semitones above the written pitch. */
  shift: number;
}

const keyOf = ({ name, version, shift }: Item) => `${name}/${version}/${shift}`;

/** The first version of everything first, then the others, then the numbers up to ten. */
function wishList(): Item[] {
  const most = Math.max(...SFX_NAMES.map(versionsOf));
  const versions = Array.from({ length: most }, (_, version) => SFX_NAMES.filter((name) => version < versionsOf(name)).map((name): Item => ({ name, version, shift: 0 })));
  const numbers = Array.from({ length: 9 }, (_, i): Item => ({ name: 'count', version: 0, shift: countingShift(i + 1) }));
  return [...versions.flat(), ...numbers];
}

/** Keeps every effect after computing it once. */
export function createSoundbox(random: () => number = Math.random): Soundbox {
  const ready = new Map<string, AudioBuffer>();
  const lastVersion = new Map<SfxName, number>();
  let running: { key: string; task: Task } | null = null;

  function compute(items: Item[]): void {
    const [item, ...others] = items;
    if (!item) return;
    const key = keyOf(item);
    if (ready.has(key)) return compute(others);
    const task = inBackground(drawEffect(item.name, item.version, item.shift), (sound) => {
      running = null;
      ready.set(key, toBuffer(sound));
      compute(others);
    });
    running = { key, task };
  }

  return {
    take(name, shift = 0) {
      const versions = versionsOf(name);
      let version = Math.floor(random() * versions);
      if (version === lastVersion.get(name)) version = (version + 1) % versions;
      lastVersion.set(name, version);

      const key = keyOf({ name, version, shift });
      if (running?.key === key) running.task.hurry();
      const known = ready.get(key);
      if (known) return known;
      const buffer = toBuffer(finish(drawEffect(name, version, shift)));
      ready.set(key, buffer);
      return buffer;
    },
    prepare: () => compute(wishList()),
  };
}
