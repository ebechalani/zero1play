import { strike } from '@zero1/audio/synth/tone.ts';
import type { Sound } from './define.ts';
import { add, blank, curve, dice, filtered, inRoom, knock, noise, ramp, shaped, sung, wandering, type Mode } from './workshop.ts';

/** The ring of a telephone: two tones that take turns so quickly that they purr, while the phone trembles on the table. */
const phone: Sound = {
  id: 'phone',
  rate: 22_050,
  make(rate) {
    const out = blank(2.1, rate);
    for (const start of [0, 1.02]) {
      for (const at of [start, start + 0.46]) {
        const seconds = 0.36;
        const level = curve([0, 0], [0.008, 1], [seconds - 0.03, 0.95], [seconds, 0]);
        sung(out, rate, at, {
          seconds,
          harmonics: 7,
          hz: (t) => (Math.floor(t / 0.032) % 2 ? 1046.5 : 1318.5),
          gain: (k, _, t) => 0.3 * level(t) * (k % 2 ? k ** -1.3 : 0.15 / k),
        });
        const tremble = sungBuzz(rate, seconds);
        add(out, tremble, rate, at, 0.3);
      }
    }
    return inRoom(out, rate, 0.4, 0.14);
  },
};

/** A little motor with a crooked weight, felt more than heard. */
function sungBuzz(rate: number, seconds: number) {
  const out = blank(seconds, rate);
  sung(out, rate, 0, { seconds, harmonics: 12, hz: curve([0, 90], [0.06, 172]), gain: (k, _, t) => (0.3 * ramp(t, 0, 0.05) * (1 - ramp(t, seconds - 0.06, seconds))) / k ** 0.7 });
  return out;
}

/** Click, and a small motor moves the film on: two pictures. */
const camera: Sound = {
  id: 'camera',
  rate: 32_000,
  make(rate) {
    const out = blank(1.8, rate);
    const mirror: Mode[] = [[410, 1, 0.05], [960, 0.8, 0.035], [1750, 0.6, 0.03], [3100, 0.4, 0.02]];
    const shutter: Mode[] = [[1420, 0.5, 0.025], [2650, 0.8, 0.03], [4200, 0.8, 0.028], [6100, 0.4, 0.02]];
    [0, 0.88].forEach((start, i) => {
      // The mirror flies up, the shutter opens, the shutter closes, the mirror falls back.
      for (const [delay, part, force] of [[0, mirror, 0.8], [0.026, shutter, 0.7], [0.1, shutter, 0.9], [0.122, mirror, 1.1]] as const) {
        knock(out, rate, start + delay, part, 0.8, 0.42 * force, 110 + i * 10 + delay * 1000);
      }
      const seconds = 0.24;
      const pull = curve([0, 0], [0.03, 1], [seconds - 0.03, 0.9], [seconds, 0]);
      sung(out, rate, start + 0.175, { seconds, harmonics: 18, hz: curve([0, 210], [0.06, 390], [seconds, 425]), gain: (k, pitch, t) => 0.035 * pull(t) * k ** -0.3 * Math.exp(-((pitch / 4200) ** 2)) });
      const gears = filtered(noise(seconds, rate, 117 + i), rate, 'band', 3600, 1);
      add(out, shaped(gears, rate, (t) => pull(t) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 62 * t))), rate, start + 0.175, 0.1);
      knock(out, rate, start + 0.175 + seconds, shutter, 0.5, 0.2, 119 + i);
    });
    return inRoom(out, rate, 0.25, 0.14);
  },
};

/** Somebody types a word on a keyboard with real switches and ends with the big key. */
const keyboard: Sound = {
  id: 'keyboard',
  rate: 32_000,
  make(rate) {
    const out = blank(2, rate);
    const roll = dice(131);
    const strokes = [0, 0.15, 0.27, 0.45, 0.56, 0.71, 0.95, 1.07, 1.21, 1.32, 1.62];
    strokes.forEach((at, i) => {
      const big = i === strokes.length - 1;
      const size = (big ? 0.72 : 1) * roll(0.9, 1.12);
      const force = big ? 1.1 : roll(0.75, 1);
      const press = (delay: number, level: number, colour: number, seed: number) => {
        const key: Mode[] = [[330 * size, 0.6, 0.05], [780 * size, 0.6, 0.045], [1500 * size * colour, 0.8, 0.035], [2900 * size * colour, 0.9, 0.028], [5200 * colour, 0.5, 0.018]];
        knock(out, rate, at + delay, key, 1.6, 0.4 * level * force, 1300 + i * 3 + seed);
      };
      // The switch clicks, the key lands on the plate, and a moment later it jumps back up.
      press(0, 0.4, 1.25, 0);
      press(0.011, 1, 1, 1);
      press((big ? 0.13 : 0.085) + roll(0, 0.02), 0.5, 1.35, 2);
    });
    return inRoom(out, rate, 0.3, 0.16);
  },
};

/** Beep, boop: a robot says hello and turns its head with a small motor. No real robot sounds like this, but every child knows it. */
const robot: Sound = {
  id: 'robot',
  rate: 22_050,
  make(rate) {
    const out = blank(2.2, rate);
    const words = [[0, 0.11, 880, 880], [0.15, 0.11, 1174.7, 1174.7], [0.3, 0.17, 587.3, 587.3], [1.32, 0.1, 987.8, 987.8], [1.46, 0.09, 740, 740], [1.59, 0.3, 698.5, 1568]] as const;
    for (const [at, seconds, from, to] of words) {
      const level = curve([0, 0], [0.006, 1], [seconds - 0.012, 0.9], [seconds, 0]);
      sung(out, rate, at, { seconds, harmonics: 15, hz: curve([0, from], [seconds, to]), gain: (k, pitch, t) => (k % 2 ? (0.32 * level(t) * Math.exp(-((pitch / 4500) ** 2))) / k : 0) });
      if (at === 0.3) strike(out.subarray(Math.round((at + seconds) * rate)), rate, 1900, [[1, 0.06, 0.12], [2.7, 0.04, 0.08]], 1);
    }
    const seconds = 0.62;
    const speed = curve([0, 0.35], [0.12, 1], [0.32, 0.9], [0.45, 1.25], [seconds, 0.3]);
    const uneven = wandering(161, 30);
    const motor = blank(seconds, rate);
    sung(motor, rate, 0, { seconds, harmonics: 20, hz: (t) => 330 * speed(t) * (1 + 0.012 * uneven(t)), gain: (k, pitch, t) => 0.1 * (0.5 + 0.5 * speed(t)) * k ** -0.4 * Math.exp(-((pitch / 3600) ** 2)) });
    add(motor, filtered(noise(seconds, rate, 162), rate, 'band', 2600, 1.2), rate, 0, 0.05);
    add(out, shaped(motor, rate, curve([0, 0], [0.03, 1], [seconds - 0.05, 0.9], [seconds, 0])), rate, 0.6);
    return inRoom(out, rate, 0.4, 0.14);
  },
};

export const machines: Sound[] = [phone, camera, keyboard, robot];
