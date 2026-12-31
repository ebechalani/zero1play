// What a step sounds like: a small effect, or a few notes that go up, down or stay.
import type { SfxName } from '@zero1/audio';
import type { StageApi } from '@zero1/engine-sdk';

type Instrument = NonNullable<NonNullable<Parameters<StageApi['note']>[1]>['instrument']>;
interface Tune {
  notes: number[];
  instrument: Instrument;
  /** Milliseconds between two notes. */
  gap: number;
}

const up = (instrument: Instrument, gap = 130): Tune => ({ notes: [60, 64, 67, 72, 76], instrument, gap });
const down = (instrument: Instrument, gap = 120): Tune => ({ notes: [79, 76, 72, 69, 67, 64], instrument, gap });

const SOUNDS: Record<string, SfxName | Tune> = {
  rise: up('harp', 200), plants: up('harp', 200), melt: down('xylophone', 170), awake: up('keys', 90),
  overField: 'whoosh', overPeak: 'whoosh', noCloud: 'whoosh', held: 'whoosh',
  rainSea: down('xylophone'), rainField: down('xylophone'), rainPeak: down('xylophone'), snow: { notes: [88, 84, 86, 81], instrument: 'harp', gap: 240 },
  pump: { notes: [48, 55, 52, 57, 55, 60], instrument: 'marimba', gap: 190 }, shower: down('marimba', 90), clean: { notes: [60, 62, 64, 67, 72], instrument: 'marimba', gap: 180 },
  equal: 'open', shut: 'close', rises: up('marimba', 230), fills: up('marimba', 200), sinks: down('marimba', 200), drains: down('marimba', 180),
  inside: { notes: [52, 52], instrument: 'trumpet', gap: 320 }, top: { notes: [60, 64, 67], instrument: 'trumpet', gap: 190 }, bottom: { notes: [60, 64, 67], instrument: 'trumpet', gap: 190 },
  solar: up('keys', 80), turbine: 'whoosh', dam: down('marimba', 70), lessWater: 'close', off: 'close', line: 'unlock', light: { notes: [72, 79], instrument: 'keys', gap: 90 },
  tooMuch: { notes: [72, 79], instrument: 'keys', gap: 90 }, match: { notes: [72, 76, 79, 84], instrument: 'keys', gap: 90 }, dark: { notes: [60, 55], instrument: 'keys', gap: 160 },
  filling: up('xylophone', 90), giving: up('xylophone', 90), evening: { notes: [67, 64, 60], instrument: 'harp', gap: 240 }, night: { notes: [64, 60, 55], instrument: 'harp', gap: 280 }, morning: up('harp', 160),
};

/** Plays what belongs to a step, softly, because the friend speaks at the same time. `later` is a timer that stands still in a pause and ends with the stage. */
export function playStep(news: string, answer: 'did' | 'same' | 'no', api: StageApi, later: (run: () => void, ms: number) => void) {
  const sound = SOUNDS[news] ?? (answer === 'did' ? 'flip' : answer === 'same' ? 'tap' : 'bump');
  if (typeof sound === 'string') return api.sfx(sound);
  sound.notes.forEach((note, i) => later(() => api.note(note, { instrument: sound.instrument, seconds: 0.4, volume: 0.45 }), i * sound.gap));
}
