import { describe, expect, it } from 'vitest';
import { brightness, findClicks, levels, partials, pulseOf, share, silences, spectrumOf, type Span } from '@zero1/audio/synth/measure.ts';
import { encodeWav } from '@zero1/audio/synth/wav.ts';
import { CORE_IDS, PACK_IDS } from '../src/ids.ts';
import { problemsOf } from './check.ts';
import { finished } from './finish.ts';
import { SOUNDS } from './index.ts';

const made = new Map(SOUNDS.map((sound) => [sound.id, { rate: sound.rate, samples: finished(sound) }]));
/** Looks at a finished sound, or at a part of it. */
function look(id: string) {
  const { samples, rate } = made.get(id)!;
  const spectrum = (from = 0, to = samples.length / rate, size = 4096) => spectrumOf(samples, rate, size, { from, to });
  return {
    pitches: (from?: number, to?: number, depth = 25, size?: number) => partials(spectrum(from, to, size), depth).map(({ hz }) => hz),
    brightness: (from?: number, to?: number) => brightness(spectrum(from, to, 1024)),
    share: (low: number, high: number, from?: number, to?: number) => share(spectrum(from, to), low, high),
    pulse: (slowest: number, fastest: number) => pulseOf([samples], rate, slowest, fastest),
    level: ({ from, to }: Span) => Math.max(...levels([samples.subarray(from * rate, to * rate)], rate)),
    pauses: (shortest: number, below: number) => silences([samples], rate, shortest, below),
    clicks: () => findClicks(samples, rate),
    seconds: samples.length / rate,
  };
}
/** The pitch closest to the one that is expected, as a ratio. */
const nearest = (pitches: number[], hz: number) => pitches.reduce((best, pitch) => (Math.abs(pitch - hz) < Math.abs(best - hz) ? pitch : best), 0) / hz;

describe('all sounds', () => {
  it('belong to a picture, and every picture has one at most', () => {
    const ids = SOUNDS.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    const pictures = new Set<string>([...Object.values(CORE_IDS), ...Object.values(PACK_IDS)].flat());
    expect(ids.filter((id) => !pictures.has(id))).toEqual([]);
  });
  it.each(SOUNDS.map(({ id }) => id))('%s has no technical faults', (id) => {
    const { samples, rate } = made.get(id)!;
    expect(problemsOf(samples, rate)).toEqual([]);
  });
  it('are the same bytes every time', () => {
    for (const sound of SOUNDS.filter(({ id }) => ['rain', 'guitar', 'clock'].includes(id))) {
      const again = encodeWav(finished(sound), sound.rate);
      expect(Buffer.from(again).equals(Buffer.from(encodeWav(made.get(sound.id)!.samples, sound.rate)))).toBe(true);
    }
  });
  it('do not click where they should flow', () => {
    for (const id of ['trumpet', 'car', 'train', 'airplane', 'ambulance', 'bee', 'owl', 'chick', 'phone', 'robot']) expect([id, look(id).clicks()]).toEqual([id, []]);
  });
});

// What is known about the real things. Whoever changes a sound can see here what made it recognisable.
describe('instruments', () => {
  it('drum: a stroke fades within a third of a second, and wires rattle above the skin', () => {
    const drum = look('drum');
    expect(drum.level({ from: 0.28, to: 0.33 })).toBeLessThan(drum.level({ from: 0.03, to: 0.08 }) - 20);
    expect(drum.share(150, 450)).toBeGreaterThan(0.5);
    expect(drum.share(2000, 12000, 0.03, 0.1)).toBeGreaterThan(0.05);
  });
  it('guitar: a chord of C that turns darker while it fades', () => {
    const guitar = look('guitar');
    const pitches = guitar.pitches(0.3, 1.5, 40, 8192);
    for (const hz of [130.8, 164.8, 196, 261.6, 392]) expect(nearest(pitches, hz)).toBeCloseTo(1, 1);
    expect(guitar.brightness(1.2, 1.5)).toBeLessThan(0.7 * guitar.brightness(0.2, 0.35));
  });
  it('piano: overtones a little too high, because its strings are stiff', () => {
    const pitches = look('piano').pitches(0.04, 0.24, 60, 8192);
    const sixth = nearest(pitches, 6 * 261.63);
    expect(sixth).toBeGreaterThan(1.002);
    expect(sixth).toBeLessThan(1.02);
  });
  it('trumpet: gets brighter as the player blows harder, and climbs to the high G', () => {
    const trumpet = look('trumpet');
    expect(trumpet.brightness(0.035, 0.05)).toBeLessThan(0.8 * trumpet.brightness(0.08, 0.13));
    expect(trumpet.pitches(0.62, 0.76, 25, 2048)[0]).toBeCloseTo(784, -1);
  });
});

describe('bells and clocks', () => {
  it('desk bell: no multiples, and it rings for longer than a second', () => {
    const bell = look('desk-bell');
    const [first, second] = bell.pitches(0.7, 1.5);
    expect(first).toBeCloseTo(2093, -1);
    expect(Math.abs(second / first - Math.round(second / first))).toBeGreaterThan(0.2);
    expect(bell.level({ from: 1.7, to: 1.8 })).toBeGreaterThan(bell.level({ from: 0.65, to: 0.8 }) - 26);
  });
  it('bicycle bell: two pushes on the lever', () => {
    const bicycle = look('bicycle');
    expect(bicycle.level({ from: 0.7, to: 0.74 })).toBeLessThan(bicycle.level({ from: 0.05, to: 0.3 }) - 12);
    expect(bicycle.level({ from: 0.76, to: 1 })).toBeGreaterThan(bicycle.level({ from: 0.05, to: 0.3 }) - 3);
  });
  it('jingle bells: nothing but high, bright tones', () => expect(look('jingle-bell').share(3000, 16000)).toBeGreaterThan(0.95));
  it('clock: nearly three ticks a second, every other one lower', () => {
    const clock = look('clock');
    expect(clock.pulse(1, 20)).toBeCloseTo(1 / 0.36, 0);
    expect(clock.brightness(0.03, 0.1)).toBeGreaterThan(1.15 * clock.brightness(0.39, 0.46));
  });
  it('phone: rings twice, waits, and rings twice', () => {
    const pauses = look('phone').pauses(0.05, -38);
    expect(pauses.filter(({ to }) => to < 1.95).map(({ from }) => Math.round(from * 10) / 10)).toHaveLength(3);
  });
});

describe('vehicles', () => {
  it('car: two horns about a third apart, first short, then long', () => {
    const [low, high] = look('car').pitches(0.4, 0.8);
    expect(high / low).toBeGreaterThan(1.18);
    expect(high / low).toBeLessThan(1.3);
  });
  it('train: a whistle of four notes, then five puffs a second', () => {
    const train = look('train');
    const pitches = train.pitches(0.45, 0.85, 20, 8192);
    for (const hz of [349, 440, 523, 587]) expect(nearest(pitches, hz)).toBeCloseTo(1, 1);
    const { samples, rate } = made.get('train')!;
    expect(pulseOf([samples.subarray(1.05 * rate)], rate, 2, 20)).toBeCloseTo(5, 0);
  });
  it('helicopter: a dozen slaps a second. Tractor: slower, and deeper', () => {
    const [helicopter, tractor] = [look('helicopter'), look('tractor')];
    expect(helicopter.pulse(2, 40)).toBeCloseTo(11.8, 0);
    expect(tractor.pulse(2, 40)).toBeGreaterThan(5.5);
    expect(tractor.pulse(2, 40)).toBeLessThan(9);
    expect(tractor.brightness()).toBeLessThan(0.7 * helicopter.brightness());
  });
  it('airplane: opens up when it is overhead, and its engine sings lower afterwards', () => {
    const plane = look('airplane');
    expect(plane.brightness(0.9, 1.2)).toBeGreaterThan(1.5 * plane.brightness(0.1, 0.4));
    expect(plane.brightness(0.9, 1.2)).toBeGreaterThan(1.5 * plane.brightness(1.8, 2.1));
    expect(plane.level({ from: 1, to: 1.2 })).toBeGreaterThan(plane.level({ from: 0.05, to: 0.2 }) + 12);
  });
  it('ambulance: high, low, high, low, a fourth apart', () => {
    const { pitches } = look('ambulance');
    // Not looking deeper than this, because the houses along the street still answer to the tone before.
    [587.3, 440, 587.3, 440].forEach((hz, i) => expect(pitches(0.08 + i * 0.47, 0.44 + i * 0.47, 15)[0]).toBeCloseTo(hz, -1));
  });
});

describe('nature', () => {
  it('bee: 230 beats of the wings a second, with a sharp edge', () => {
    const bee = look('bee');
    expect(bee.pitches(0.4, 0.7, 25, 2048)[0]).toBeGreaterThan(205);
    expect(bee.pitches(0.4, 0.7, 25, 2048)[0]).toBeLessThan(255);
    expect(bee.share(600, 6000)).toBeGreaterThan(0.12);
  });
  it('owl: a nearly pure tone', () => {
    const owl = look('owl');
    expect(owl.share(580, 800)).toBeGreaterThan(0.97);
    expect(owl.pitches(1.2, 1.5)[0]).toBeCloseTo(725, -2);
  });
  it('frog: two bands of tones that climb from the first syllable to the second', () => {
    const frog = look('frog');
    expect(frog.share(700, 1500) + frog.share(1800, 4500)).toBeGreaterThan(0.8);
    expect(frog.brightness(0.22, 0.34)).toBeGreaterThan(1.1 * frog.brightness(0.05, 0.17));
  });
  it('chick: calls between three and four and a half kilohertz that fall at the end', () => {
    const chick = look('chick');
    expect(chick.share(2700, 4700)).toBeGreaterThan(0.95);
    expect(chick.brightness(0.05, 0.09)).toBeGreaterThan(chick.brightness(0.1, 0.14) + 300);
  });
  it('rain: no tone stands out, and it never stops', () => {
    const rain = look('rain');
    expect(rain.share(1000, 12000)).toBeGreaterThan(0.9);
    expect(rain.level({ from: 0.5, to: 1.6 }) - Math.min(...Array.from({ length: 11 }, (_, i) => rain.level({ from: 0.5 + i / 10, to: 0.6 + i / 10 })))).toBeLessThan(12);
  });
});

describe('machines', () => {
  it('keyboard and camera: hard clicks with silence between them', () => {
    for (const id of ['keyboard', 'camera']) expect([id, look(id).pauses(0.03, -38).length > 1]).toEqual([id, true]);
  });
  it('robot: beeps made of odd tones only, like a very simple computer', () => {
    const pitches = look('robot').pitches(0.34, 0.48, 25);
    expect(pitches[1] / pitches[0]).toBeCloseTo(3, 1);
  });
});
