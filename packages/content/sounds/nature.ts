import type { Sound } from './define.ts';
import { add, blank, curve, dice, fading, filtered, inRoom, noise, ramp, shaped, sung, through, wandering, type Curve } from './workshop.ts';

/** A honeybee beats its wings 230 times a second. It flies past, turns and comes back. */
const bee: Sound = {
  id: 'bee',
  rate: 22_050,
  make(rate) {
    const seconds = 2.2;
    const out = blank(seconds, rate);
    const near = curve([0, 0.25], [0.55, 1], [1.05, 0.4], [1.6, 0.95], [seconds, 0.15]);
    const effort = wandering(61, 5);
    const tremble = wandering(62, 45);
    sung(out, rate, 0, {
      seconds,
      harmonics: 40,
      hz: (t) => 226 * (1 + 0.05 * effort(t) + 0.012 * tremble(t) - 0.035 * ramp(t, 0.4, 0.8) + 0.05 * ramp(t, 1, 1.4) - 0.05 * ramp(t, 1.5, 1.9)),
      // Wings push the air twice in every beat, so the second tone is as strong as the first. The nearer the bee, the sharper the buzz.
      gain: (k, pitch, t) => 0.16 * near(t) * (1 + 0.14 * tremble(t + 3)) * (k % 2 ? 0.75 : 1) * k ** -0.75 * Math.exp(-((pitch / (1500 + 2300 * near(t))) ** 1.4)),
      phase: (k) => 0.03 * k * k,
    });
    const air = filtered(noise(seconds, rate, 63), rate, 'band', 1400, 0.8);
    add(out, shaped(air, rate, (t) => near(t) ** 2 * (0.6 + 0.4 * Math.sin(2 * Math.PI * 226 * t))), rate, 0, 0.035);
    return shaped(out, rate, curve([0, 0], [0.15, 1], [seconds - 0.2, 1], [seconds, 0]));
  },
};

/** A tawny owl at night: one long call, a pause, and an answer that trembles. Almost a pure tone, with a forest around it. */
const owl: Sound = {
  id: 'owl',
  rate: 22_050,
  make(rate) {
    const out = blank(2.3, rate);
    const call = (at: number, seconds: number, hz: Curve, level: Curve) => {
      sung(out, rate, at, { seconds, hz, harmonics: 4, gain: (k, _, t) => level(t) * [0, 1, 0.055, 0.03, 0.008][k] });
      const breath = filtered(filtered(noise(seconds, rate, 81 + at * 10), rate, 'band', hz, 5), rate, 'band', hz, 2);
      add(out, shaped(breath, rate, level), rate, at, 0.14);
    };
    const shake: Curve = (t) => Math.sin(2 * Math.PI * 11.5 * t);
    call(0, 0.52, curve([0, 640], [0.1, 735], [0.3, 725], [0.52, 655]), curve([0, 0], [0.08, 0.8], [0.25, 1], [0.52, 0]));
    call(0.76, 0.11, curve([0, 640], [0.05, 690], [0.11, 660]), curve([0, 0], [0.04, 0.5], [0.11, 0]));
    const long = curve([0, 660], [0.12, 735], [0.6, 715], [0.88, 640]);
    const swell = curve([0, 0], [0.12, 0.75], [0.45, 1], [0.6, 0.85], [0.88, 0]);
    const trembling: Curve = (t) => 1 - ramp(t, 0.45, 0.7);
    call(0.94, 0.88, (t) => long(t) * (1 + 0.012 * shake(t) * trembling(t)), (t) => swell(t) * (1 - 0.34 * trembling(t) * (0.5 + 0.5 * shake(t))));
    return inRoom(out, rate, 1.4, 0.3);
  },
};

/** Ribbit: a tree frog lets its vocal cords snap open, slowly at first and then faster, and its throat bag answers every time. */
const frog: Sound = {
  id: 'frog',
  rate: 22_050,
  make(rate) {
    const out = blank(2.2, rate);
    const roll = dice(71);
    for (const [start, force] of [[0, 0.9], [0.72, 1], [1.42, 0.95]] as const) {
      const call = blank(0.5, rate);
      const syllables = [
        { at: 0, seconds: 0.15, slow: 62, fast: 84, low: 900, high: 2050, level: 0.75 },
        { at: 0.185, seconds: 0.13, slow: 96, fast: 128, low: 1150, high: 2500, level: 1 },
      ];
      for (const { at, seconds, slow, fast, low, high, level } of syllables) {
        const swell = curve([0, 0.25], [seconds * 0.6, 1], [seconds, 0.35]);
        for (let t = 0; t < seconds; t += 1 / (slow + ((fast - slow) * t) / seconds) * roll(0.97, 1.03)) {
          const open = 1 + 0.12 * (t / seconds);
          const snap = blank(0.04, rate);
          snap[0] = 1;
          snap[2] = -0.8;
          const throat = through(snap, rate, [[low * open, 1, 9], [high * open, 1.1, 11], [high * 1.5, 0.35, 9], [low * 0.55, 0.3, 5]]);
          add(call, throat, rate, at + t, level * swell(t) * roll(0.9, 1.08));
        }
      }
      add(out, filtered(call, rate, 'low', 4200), rate, start, force);
    }
    return inRoom(out, rate, 0.6, 0.18);
  },
};

/** Cheep, cheep: every call jumps up and falls again, much higher than any person can sing. */
const chick: Sound = {
  id: 'chick',
  rate: 22_050,
  make(rate) {
    const out = blank(2.1, rate);
    const roll = dice(91);
    for (const [at, force] of [[0, 0.8], [0.27, 1], [0.56, 0.9], [1.05, 1], [1.33, 0.95], [1.62, 0.8]] as const) {
      const pitch = roll(0.95, 1.05);
      const seconds = roll(0.115, 0.15);
      const voice = curve([0, 3050 * pitch], [0.022, 4250 * pitch], [0.05, 4100 * pitch], [seconds, 2850 * pitch]);
      const level = curve([0, 0], [0.012, 0.8], [0.05, 1], [seconds, 0]);
      const rough = wandering(92 + at * 10, 160);
      sung(out, rate, at, { seconds, harmonics: 2, hz: (t) => voice(t) * (1 + 0.006 * rough(t)), gain: (k, _, t) => force * level(t) * (1 + 0.15 * rough(t + 1)) * (k === 1 ? 1 : 0.07) });
    }
    return inRoom(out, rate, 0.5, 0.12);
  },
};

/** Rain on leaves and stones: thousands of small drops, and now and then a big one into a puddle. */
const rain: Sound = {
  id: 'rain',
  rate: 32_000,
  make(rate) {
    const seconds = 2.2;
    const out = blank(seconds, rate);
    const roll = dice(101);
    for (let i = 0; i < 1300; i++) {
      // Most drops are small and far away. The few that fall close by are what tells rain from a waterfall.
      const near = 1 / (0.012 + roll());
      const hz = 1500 * 2 ** roll(0, 2.7) * near ** -0.12;
      const drop = shaped(noise(0.025, rate, 2000 + i), rate, fading(roll(0.006, 0.018)));
      add(out, filtered(drop, rate, 'band', hz, 2.5), rate, roll(0, seconds), 0.012 * near);
    }
    for (let i = 0; i < 9; i++) {
      // A bubble closes under the water, and its note climbs while it does.
      const hz = roll(650, 1500);
      const plip = fading(roll(0.05, 0.09));
      const level = roll(0.1, 0.22);
      sung(out, rate, i * 0.24 + roll(0, 0.16), { seconds: 0.1, harmonics: 1, phase: () => 0, hz: (t) => hz * (1 + 5 * t), gain: (_, __, t) => level * ramp(t, 0, 0.002) * plip(t) });
    }
    const far = filtered(filtered(noise(seconds, rate, 102), rate, 'high', 900), rate, 'low', 6500);
    add(out, far, rate, 0, 0.06);
    return shaped(out, rate, curve([0, 0], [0.25, 1], [seconds - 0.35, 1], [seconds, 0]));
  },
};

export const nature: Sound[] = [bee, owl, frog, chick, rain];
