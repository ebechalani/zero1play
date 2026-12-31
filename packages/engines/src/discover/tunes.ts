// A short tune for each instrument, made for this game, in the scales and rhythms of its home.
import type { Instrument } from '@zero1/audio';
import type { InstrumentId } from './pools.ts';

export interface Note {
  /** Milliseconds from the beginning. */
  at: number;
  pitch: number;
  seconds: number;
  instrument: Instrument;
  volume?: number;
}

/**
 * One voice: every word is one step. A number is a note, `.` is silence, and `-` lets the note before
 * it go on. `ring` is how long a note sounds, measured by its own time.
 */
function voice(instrument: Instrument, step: number, score: string, { volume, ring = 1 }: { volume?: number; ring?: number } = {}): Note[] {
  const words = score.trim().split(/\s+/);
  return words.flatMap((word, i) => {
    if (word === '.' || word === '-') return [];
    let steps = 1;
    while (words[i + steps] === '-') steps++;
    // Two numbers with a plus sound together.
    return word.split('+').map((pitch) => ({ at: i * step, pitch: Number(pitch), seconds: (steps * step * ring) / 1000, instrument, ...(volume ? { volume } : {}) }));
  });
}

/** Deep and high beats of a drum: D in the middle, T at the edge, k softly. */
const drum = (step: number, score: string, [deep, high]: [number, number], rim: Instrument): Note[] =>
  score.trim().split(/\s+/).flatMap((word, i): Note[] => {
    const at = i * step;
    if (word === 'D') return [{ at, pitch: deep, seconds: 0.3, instrument: 'handdrum' }];
    if (word === 'O') return [{ at, pitch: deep + 7, seconds: 0.22, instrument: 'handdrum' }];
    if (word === 'T') return [{ at, pitch: high, seconds: 0.1, instrument: 'handdrum' }, { at, pitch: high + 12, seconds: 0.05, instrument: rim, volume: 0.5 }];
    if (word === 'k') return [{ at, pitch: high, seconds: 0.08, instrument: 'handdrum', volume: 0.5 }];
    return [];
  });

export const TUNES: Record<InstrumentId, Note[]> = {
  // A waltz that sings.
  violin: voice('strings', 300, '67 - 72 76 - 74 72 - 71 72 - - 69 - 74 77 - 76 74 - 71 72 - -', { ring: 0.9 }),
  // A quick call and its answer.
  djembe: drum(150, 'D . T T O . T . D D . T O T T . D . T T O . T . D . D . D . . .', [48, 67], 'woodblock'),
  // Hijaz, with its wide step in the middle.
  oud: voice('guitar', 230, '50 . 62 63 66 - 67 66 63 - 62 . 66 67 69 70 69 67 66 63 62 - 50+62 - - -', { ring: 1.5 }),
  // Five notes from the mountains.
  'pan-flute': voice('flute', 260, '69 72 74 76 - 79 76 74 72 74 - 69 67 69 - - 76 74 72 69 67 69 - -', { ring: 0.8 }),
  // One note never stops: that is the air in the bag.
  bagpipes: [
    ...voice('horns', 220, `45+52 ${'- '.repeat(12)}`.repeat(2), { volume: 0.55 }),
    ...voice('trumpet', 220, '69 - 73 76 - 74 73 71 69 - 73 76 81 - 78 76 74 73 71 73 69 - - - . .', { volume: 0.6 }),
  ],
  // Sunny and off the beat.
  'steel-drum': voice('vibes', 170, '72 . 76 79 . 76 81 - 79 . 76 72 . 74 76 - 77 . 81 77 . 76 74 . 71 74 79 . 72+76 - - -', { ring: 1.4 }),
  // Deep breath on one single note.
  didgeridoo: [...voice('horns', 200, '36 - - 36 . 36 36 - - 43 36 - 36 - - 36 . 36 36 - 43 - 36 - - -', { ring: 0.95 }), ...voice('shaker', 200, '. . 60 . . 60 . . 60 . . 60 . . 60 . . 60 . . 60 . . . . .', { volume: 0.35 })],
  // A deep string hums below a slowly rising tune.
  sitar: [...voice('bass', 210, '48 . . . 55 . . . 48 . . . 55 . . . 48 . . . 48 - - -', { volume: 0.55 }), ...voice('harp', 210, '60 . 64 65 67 . 70 67 72 - 70 67 65 67 65 64 60 61 64 61 60 - - -', { ring: 1.8 })],
  // Slow and big, then faster and faster.
  taiko: [0, 700, 1400, 1900, 2300, 2620, 2880, 3080, 3240, 3380, 3520, 3660, 4200].map((at, i): Note => ({ at, pitch: i % 2 ? 40 : 36, seconds: 0.5, instrument: 'handdrum' })),
  // Dum tak, tak dum tak: a rhythm for dancing.
  darbuka: drum(170, 'D . T k . k T . D . D . T . k k D . T k . k T . D . D . T . . .', [55, 79], 'tok'),
  // A circle that begins again and again.
  mbira: voice('kalimba', 175, '55+67 . 71 64 . 74 59 . 76 55 67 . 60+72 . 71 64 . 67 59 . 74 55 71 . 55+67 - - -', { ring: 1.6 }),
  // Three fingers roll without a break.
  banjo: voice('ukulele', 120, '67 71 74 79 71 74 67 71 72 76 79 84 76 79 72 76 74 78 81 86 78 81 74 78 79 74 71 67 67+71+74 - - -', { ring: 1.6 }),
  // Water that runs down over the strings.
  guzheng: voice('harp', 150, '86 84 81 79 76 74 72 69 67 - 74 - 76 79 - 76 74 - 72 69 - 67 69 72 74 - - 79 81 84 86 -', { ring: 2.2 }),
  // Bayati, long and thoughtful.
  nay: voice('flute', 330, '62 - 64 65 - 67 65 64 62 - 60 62 64 - 62 - - -', { ring: 1.02 }),
  // The strings are plucked so quickly that they tremble.
  qanun: voice('pizzicato', 95, '74 74 74 74 75 75 78 78 79 79 79 79 78 78 75 75 74 74 72 72 70 70 72 72 74 74 74 74 62+74 . . 79 78 75 74 . 62+74 - - -', { ring: 2 }),
  // It begins slowly, and everybody wants to dance.
  balalaika: [...voice('ukulele', 260, '64 . 69 - 71 72 - 71 69 -', { ring: 1.3 }), ...voice('ukulele', 130, '76 76 74 74 72 72 71 71 69 71 72 74 76 - 69+76 - - -', { ring: 1.3 }).map((note) => ({ ...note, at: note.at + 2600 }))],
};

export const lengthOf = (tune: Note[]) => Math.max(...tune.map(({ at, seconds }) => at + seconds * 1000)) + 250;
