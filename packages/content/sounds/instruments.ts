import { strike, type Samples } from '@zero1/audio/synth/tone.ts';
import type { Sound } from './define.ts';
import { add, blank, clamped, curve, dice, fading, filtered, inRoom, mixed, noise, ramp, shaped, sung, wandering } from './workshop.ts';

/**
 * A string: many tones that are nearly, but not quite, multiples of the lowest one,
 * because a real string is a little stiff. High ones fade much sooner. Every tone is a
 * pair, since a string swings up and down as well as sideways, and the two drift apart.
 */
function string(out: Samples, rate: number, at: number, hz: number, { stiffness, gain, fade, spread }: {
  stiffness: number;
  gain(n: number, hz: number): number;
  fade(hz: number): number;
  /** Distance of the pair in hertz. */
  spread: number;
}): void {
  const part = out.subarray(Math.round(at * rate));
  for (let n = 1; ; n++) {
    const pitch = hz * n * Math.sqrt(1 + stiffness * n * n);
    if (pitch > 9500) return;
    const level = gain(n, pitch);
    if (level < 0.0004) continue;
    strike(part, rate, pitch, [[1, 1, fade(pitch) * 0.35]], level * 0.6);
    strike(part, rate, pitch + spread * (1 + n * 0.1), [[1, 1, fade(pitch)]], level * 0.4);
  }
}

/** Resonances of a wooden box, as a factor for a tone of this pitch. */
const box = (hz: number, resonances: readonly [hz: number, level: number, focus: number][]) =>
  resonances.reduce((sum, [centre, level, focus]) => sum + level / (1 + (focus * (hz / centre - centre / hz)) ** 2), 1);

/** A chord of C on five strings, strummed slowly with a pick. */
const guitar: Sound = {
  id: 'guitar',
  rate: 22_050,
  make(rate) {
    const out = blank(2.3, rate);
    const roll = dice(11);
    [130.81, 164.81, 196, 261.63, 392].forEach((hz, i) => {
      const at = i * 0.042 + roll(0, 0.006);
      const wound = i < 3;
      string(out, rate, at, hz, {
        stiffness: wound ? 0.00009 : 0.00003,
        // Plucked a fifth of the way along the string, which silences every fifth tone.
        gain: (n, pitch) =>
          (Math.abs(Math.sin(Math.PI * n * 0.19)) / n ** 0.85) *
          Math.exp(-((pitch / 5200) ** 1.6)) *
          box(pitch, [[104, 0.9, 6], [205, 1.3, 7], [395, 1.2, 4], [2500, 1.4, 1.1]]) *
          roll(0.8, 1.2) * (0.8 + i * 0.07),
        fade: (pitch) => 5.5 / (1 + (pitch / 1400) ** 1.2),
        spread: 0.35,
      });
      // The pick lets go of the string.
      const pick = shaped(noise(0.03, rate, 40 + i), rate, fading(0.012));
      add(out, filtered(pick, rate, 'band', 2400 + i * 250, 1.1), rate, at - 0.002, 0.16);
    });
    return shaped(inRoom(out, rate, 0.45, 0.14), rate, curve([1.4, 1], [2.17, 0]));
  },
};

/** The first notes everybody plays: up the chord of C with the pedal down. */
const piano: Sound = {
  id: 'piano',
  rate: 22_050,
  make(rate) {
    const out = blank(2.3, rate);
    const roll = dice(5);
    const notes = [[261.63, 0, 0.8], [329.63, 0.24, 0.85], [392, 0.48, 0.9], [523.25, 0.72, 1]] as const;
    for (const [hz, at, force] of notes) {
      // Three strings for every key, never in perfect agreement. That is the slow shimmer of a piano.
      for (const cents of [-0.7, 0, 0.9]) {
        string(out, rate, at, hz * 2 ** (cents / 1200), {
          stiffness: 0.00036 * (hz / 262) ** 1.5,
          // The hammer strikes an eighth of the way along and is too soft for the highest tones.
          gain: (n, pitch) =>
            (force * (0.12 + Math.abs(Math.sin((Math.PI * n) / 8.2))) * Math.exp(-((pitch / 1500) ** 0.9)) * box(pitch, [[240, 0.5, 2], [900, 0.4, 1.5]]) * roll(0.85, 1.15)) / n ** 0.35,
          fade: (pitch) => 11 / (1 + (pitch / 700) ** 1.1),
          spread: 0.12,
        });
      }
      // The knock of the key and the hammer on wood.
      const knock = filtered(filtered(noise(0.12, rate, Math.round(hz)), rate, 'low', 420), rate, 'high', 70);
      add(out, shaped(knock, rate, (t) => ramp(t, 0, 0.002) * fading(0.09)(t)), rate, at, 0.9 * force);
    }
    return shaped(inRoom(out, rate, 0.7, 0.2), rate, curve([1.5, 1], [2.17, 0]));
  },
};

/** Two sticks on a marching drum: one, two, one-two-three. */
const drum: Sound = {
  id: 'drum',
  rate: 32_000,
  make(rate) {
    const out = blank(1.9, rate);
    const roll = dice(3);
    const beat = 0.34;
    const strokes = [[0, 1], [1, 0.85], [2, 0.9], [2.5, 0.75], [3, 1]] as const;
    for (const [place, force] of strokes) {
      const at = place * beat + roll(0, 0.004);
      // A skin sounds a little higher while it is still stretched by the stroke.
      const bend = (hz: number): ((t: number) => number) => (t) => hz * (1 + 0.09 * force * Math.exp(-t / 0.03));
      const skin = [[1, 1, 0.42], [1.59, 0.65, 0.3], [2.14, 0.42, 0.24], [2.3, 0.3, 0.2], [2.65, 0.26, 0.17], [2.92, 0.2, 0.14], [3.6, 0.14, 0.1]] as const;
      for (const [ratio, level, fade] of skin) {
        const ring = fading(fade);
        sung(out, rate, at, { hz: bend(228 * ratio), seconds: fade, harmonics: 1, phase: () => 0, gain: (_, __, t) => 0.5 * level * force * ring(t) });
      }
      // The wires under the drum rattle against the lower skin, a moment after the stroke.
      const wires = filtered(filtered(noise(0.4, rate, 70 + place * 2), rate, 'high', 1500), rate, 'low', 9000);
      add(out, shaped(wires, rate, (t) => ramp(t, 0.001, 0.006) * (0.75 * fading(0.11)(t) + 0.25 * fading(0.32)(t))), rate, at, 0.95 * force);
      const stick = filtered(noise(0.02, rate, 90 + place * 2), rate, 'band', 2900, 1.4);
      add(out, shaped(stick, rate, fading(0.012)), rate, at, 1.5 * force);
    }
    return inRoom(out, rate, 0.4, 0.16);
  },
};

/** The call of a herald: three short notes up the chord and a long one on top. */
const trumpet: Sound = {
  id: 'trumpet',
  rate: 22_050,
  make(rate) {
    const out = blank(2.2, rate);
    const notes = [[392, 0, 0.13], [523.25, 0.16, 0.13], [659.26, 0.32, 0.13], [783.99, 0.48, 1.15]] as const;
    notes.forEach(([hz, at, seconds], i) => {
      const long = seconds > 0.5;
      // How hard the player blows. The louder a trumpet, the brighter: its high tones grow much faster than the low ones.
      const breath = curve([0, 0], [0.028, 1], [0.09, 0.86], [seconds * 0.8, long ? 0.95 : 0.8], [seconds, 0]);
      const swing = (t: number) => (long ? ramp(t, 0.3, 0.7) * Math.sin(2 * Math.PI * 5.4 * t) : 0);
      const unsteady = wandering(20 + i, 24);
      sung(out, rate, at, {
        seconds,
        harmonics: 24,
        // The lips find their note from slightly below.
        hz: (t) => hz * 2 ** ((-55 * Math.exp(-t / 0.018) + 16 * swing(t) + 3 * unsteady(t)) / 1200),
        gain(k, pitch, t) {
          const power = clamped(breath(t) * (1 + 0.07 * swing(t) + 0.03 * unsteady(t + 9)));
          // The bell of the trumpet sends out high tones and keeps low ones inside.
          const bell = pitch / Math.hypot(pitch, 1250);
          return 0.5 * power * bell * Math.exp(-(k - 1) * mixed(1.5, 0.3, power)) * (1 + 0.5 / (1 + ((pitch - 2600) / 700) ** 2));
        },
      });
      const spit = filtered(noise(0.05, rate, 60 + i), rate, 'band', 2200, 0.8);
      add(out, shaped(spit, rate, (t) => ramp(t, 0, 0.006) * fading(0.05)(t)), rate, at, 0.07);
    });
    return inRoom(out, rate, 0.9, 0.3);
  },
};

export const instruments: Sound[] = [drum, guitar, piano, trumpet];
