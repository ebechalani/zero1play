import type { Samples } from '@zero1/audio/synth/tone.ts';
import type { Sound } from './define.ts';
import { add, blank, clamped, curve, dice, driven, fading, filtered, inRoom, mixed, noise, ramp, shaped, sung, through, wandering, type Curve } from './workshop.ts';

/** Beep beep: two horns a third apart, as in most cars, so that nobody can overhear them. */
const car: Sound = {
  id: 'car',
  rate: 22_050,
  make(rate) {
    const out = blank(1.35, rate);
    for (const [at, seconds] of [[0, 0.17], [0.29, 0.5]] as const) {
      const press = curve([0, 0], [0.012, 1], [seconds - 0.02, 0.97], [seconds, 0]);
      for (const [hz, level] of [[415, 1], [523, 0.85]] as const) {
        sung(out, rate, at, {
          seconds,
          harmonics: 24,
          // The steel plate needs a moment to swing at full speed.
          hz: (t) => hz * (1 - 0.05 * Math.exp(-t / 0.008)),
          // A sharp buzz that a disc on top of the horn throws out between two and four kilohertz.
          gain: (k, pitch, t) => 0.12 * level * press(t) * k ** -0.35 * Math.exp(-((pitch / 5200) ** 2)) * (1 + 1.6 / (1 + ((pitch - 2900) / 900) ** 2)),
        });
      }
    }
    return inRoom(out, rate, 0.8, 0.22);
  },
};

/** One puff of steam from the chimney. */
function puff(rate: number, seed: number, force: number): Samples {
  const steam = noise(0.3, rate, seed);
  const chimney = through(steam, rate, [[320, 1, 1.1], [820, 0.75, 1.2], [2300, 0.35, 0.8]]);
  return shaped(chimney, rate, (t) => force * ramp(t, 0, 0.022) * (0.8 * fading(0.24)(t) + 0.2 * fading(0.6)(t)));
}

/** A steam engine whistles, first short, then long, and puffs away. */
const train: Sound = {
  id: 'train',
  rate: 22_050,
  make(rate) {
    const out = blank(2.4, rate);
    // Every fourth puff is the strongest. The first ones hide under the whistle.
    for (let i = 0; i < 8; i++) add(out, puff(rate, 400 + i, i % 4 === 0 ? 1 : 0.7), rate, 0.38 + i * 0.2, i < 3 ? 0.5 : 1);
    // Four pipes blown together give the friendly chord of old locomotives.
    const pipes = [349.2, 440, 523.3, 587.3];
    for (const [at, seconds] of [[0, 0.19], [0.25, 0.7]] as const) {
      const steam = curve([0, 0], [0.05, 0.75], [0.12, 1], [seconds - 0.12, 0.95], [seconds, 0]);
      pipes.forEach((hz, i) => {
        const flutter = wandering(50 + i, 14);
        sung(out, rate, at, {
          seconds,
          harmonics: 9,
          // The note climbs while the pressure builds up, and sinks when the driver lets go of the cord.
          hz: (t) => hz * 2 ** ((-260 * Math.exp(-t / 0.035) - 170 * ramp(t, seconds - 0.14, seconds) + 5 * flutter(t)) / 1200),
          // Pipes that are closed at one end leave out every second tone.
          gain: (k, _, t) => 0.1 * steam(t) * (1 + 0.12 * flutter(t + 5)) * (k % 2 ? k ** -1.25 : 0.12 / k),
        });
        const air = filtered(filtered(noise(seconds, rate, 60 + i), rate, 'band', hz * 1.01, 9), rate, 'band', hz * 1.01, 3);
        add(out, shaped(air, rate, steam), rate, at, 0.45);
      });
      add(out, shaped(filtered(noise(seconds, rate, 80), rate, 'band', 3400, 0.7), rate, steam), rate, at, 0.06);
    }
    return inRoom(out, rate, 1.2, 0.22);
  },
};

/** The slap of the blades, a dozen times a second, and the turbine above it. */
const helicopter: Sound = {
  id: 'helicopter',
  rate: 22_050,
  make(rate) {
    const seconds = 2.2;
    const out = blank(seconds, rate);
    const roll = dice(41);
    const beat = 1 / 11.8;
    for (let i = 0; i * beat < seconds; i++) {
      // The two blades are never perfectly alike.
      const force = (i % 2 ? 0.86 : 1) * roll(0.94, 1.04);
      const slap = shaped(noise(0.11, rate, 500 + i), rate, (t) => ramp(t, 0, 0.007) * fading(0.085)(t));
      add(out, through(slap, rate, [[190, 1, 1.6], [460, 1.5, 1.2], [1150, 0.95, 1]]), rate, i * beat, force);
      sung(out, rate, i * beat, { seconds: 0.09, harmonics: 3, phase: () => 0, hz: (t) => 96 - 260 * t, gain: (k, _, t) => (0.3 * force * fading(0.075)(t)) / k });
    }
    const wash = (t: number) => 0.35 + 0.65 * fading(0.09)(t % beat);
    const air = filtered(filtered(noise(seconds, rate, 42), rate, 'high', 700), rate, 'low', 3800);
    add(out, shaped(air, rate, wash), rate, 0, 0.26);
    const uneven = wandering(43, 7);
    // The small rotor at the tail hums, the turbine whistles.
    sung(out, rate, 0, { seconds, harmonics: 14, hz: (t) => 118 + uneven(t), gain: (k, _, t) => (0.05 * wash(t)) / k ** 0.6 });
    sung(out, rate, 0, { seconds, harmonics: 2, hz: (t) => 3150 + 14 * uneven(t), gain: (k) => 0.018 / k });
    return shaped(out, rate, curve([0, 0], [0.12, 0.55], [1.1, 1], [2, 0.8], [seconds, 0]));
  },
};

/** A jet passes overhead: it comes nearer, roars, and leaves with a lower voice. */
const airplane: Sound = {
  id: 'airplane',
  rate: 22_050,
  make(rate) {
    const seconds = 2.2;
    const overhead = 1.05;
    /** -1 is far ahead, 0 overhead, 1 far behind. */
    const way: Curve = (t) => Math.tanh((t - overhead) / 0.5);
    const near: Curve = (t) => 1 / Math.cosh((t - overhead) / 0.52);
    // Air swallows high tones on a long way, so the roar opens up and closes again.
    const roar = filtered(filtered(noise(seconds, rate, 77), rate, 'low', (t) => 350 + 5200 * near(t) ** 1.6), rate, 'low', (t) => 700 + 5000 * near(t));
    const out = through(roar, rate, [[230, 0.9, 0.7], [700, 0.6, 0.7]], 0.55);

    // The echo from the ground arrives a little later and wipes out certain tones. They sweep down and up again as it passes.
    const direct = out.slice();
    const late: Curve = (t) => (0.0008 + 0.0062 * near(t) ** 1.4) * rate;
    for (let i = 0; i < out.length; i++) {
      const at = i - late(i / rate);
      const place = Math.floor(at);
      if (place >= 0) out[i] += 0.72 * mixed(direct[place], direct[place + 1], at - place);
    }
    // The blades of the engine sing: high while it comes, lower when it has passed.
    const pitch: Curve = (t) => 2450 * (1 - 0.2 * way(t));
    const unsteady = wandering(78, 18);
    sung(out, rate, 0, { seconds, harmonics: 3, hz: (t) => pitch(t) * (1 + 0.002 * unsteady(t)), gain: (k, _, t) => (0.11 * near(t) ** 1.2 * clamped(1.1 - 0.75 * way(t))) / k });
    const breath = filtered(filtered(noise(seconds, rate, 79), rate, 'band', pitch, 14), rate, 'band', pitch, 6);
    add(out, shaped(breath, rate, (t) => near(t) ** 1.2), rate, 0, 0.8);
    return shaped(out, rate, (t) => near(t) ** 1.25 * ramp(t, 0, 0.15) * (1 - ramp(t, 1.9, seconds)));
  },
};

/** The horn loudspeaker on the roof of an emergency vehicle: loud in the middle, nothing below. */
const loudspeaker = (hz: number) => (hz / Math.hypot(hz, 700)) ** 2 * Math.exp(-((hz / 4300) ** 2)) * (1 + 1.2 / (1 + ((hz - 1500) / 500) ** 2) + 0.8 / (1 + ((hz - 2900) / 500) ** 2));

/** High, low, high, low. */
const ambulance: Sound = {
  id: 'ambulance',
  rate: 22_050,
  make(rate) {
    const step = 0.47;
    const seconds = 4 * step;
    const out = blank(2.3, rate);
    const hz: Curve = (t) => {
      const [low, high] = [440, 587.3];
      const turn = t % (2 * step);
      return turn < step ? low + (high - low) * ramp(turn, -0.012, 0.012) : high + (low - high) * ramp(turn - step, -0.012, 0.012);
    };
    const level = curve([0, 0], [0.02, 1], [seconds - 0.04, 1], [seconds, 0]);
    sung(out, rate, 0, { seconds, hz, harmonics: 24, gain: (k, pitch, t) => 0.4 * level(t) * (k % 2 ? 1 : 0.45) * k ** -0.7 * loudspeaker(pitch) });
    return inRoom(driven(out, 1.4), rate, 1.4, 0.3);
  },
};

/** Tuk, tuk, tuk: an old engine with one big cylinder. Every stroke puffs through the pipe on the hood and rattles its lid. */
const tractor: Sound = {
  id: 'tractor',
  rate: 22_050,
  make(rate) {
    const seconds = 2.2;
    const out = blank(seconds, rate);
    const roll = dice(51);
    // The farmer steps on the pedal.
    const gap: Curve = curve([0, 0.155], [0.5, 0.155], [2, 0.115]);
    for (let at = 0.01, i = 0; at < seconds - 0.1; at += gap(at) * roll(0.985, 1.015), i++) {
      const force = roll(0.88, 1.05);
      const blast = shaped(noise(0.12, rate, 600 + i), rate, (t) => ramp(t, 0, 0.004) * fading(0.06)(t));
      add(out, through(blast, rate, [[125, 1.3, 4], [270, 1.7, 3.5], [540, 1.7, 3], [1200, 0.8, 1.5]]), rate, at, force);
      sung(out, rate, at, { seconds: 0.12, harmonics: 5, phase: () => 0, hz: (t) => 88 + 40 * Math.exp(-t / 0.02), gain: (k, _, t) => (0.3 * force * fading(0.1)(t)) / k ** 0.5 });
      // Lid and valves, a moment after the stroke.
      const clatter = shaped(noise(0.03, rate, 700 + i), rate, fading(0.02));
      add(out, filtered(clatter, rate, 'band', 3100, 5), rate, at + 0.045, 0.3 * force);
      add(out, filtered(clatter.slice(), rate, 'band', 1900, 4), rate, at + gap(at) / 2, 0.16);
    }
    const rumble = filtered(noise(seconds, rate, 52), rate, 'band', 600, 0.6);
    add(out, rumble, rate, 0, 0.07);
    return shaped(driven(out, 1.6), rate, curve([0, 0.8], [2, 1], [seconds, 0]));
  },
};

export const vehicles: Sound[] = [car, train, helicopter, airplane, ambulance, tractor];
