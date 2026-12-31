// Short pieces to read. The songs are so old that they belong to everybody: "Frère Jacques" and
// "Au clair de la lune" come from the 18th century, so does "Ah ! vous dirai-je, maman", which became
// "Twinkle, twinkle", and Beethoven wrote the "Ode to Joy" in 1824. The others are our own.
import type { Difficulty } from '@zero1/core';

export const SONGS = ['frere-jacques', 'twinkle', 'au-clair', 'ode', 'own'] as const;
export type Song = (typeof SONGS)[number];

export interface TuneNote {
  pitch: number;
  /** 1 is a black note with a stem. */
  beats: number;
}
export interface Tune {
  id: string;
  song: Song;
  level: Difficulty;
  notes: TuneNote[];
}

const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Reads "C E G c:2": a small letter is an octave higher, # a half step, and the number says how long the note is. */
export function readTune(text: string): TuneNote[] {
  return text.split(' ').map((word) => {
    const [, letter, sharp, beats] = /^([A-Ga-g])(#?)(?::([\d.]+))?$/.exec(word)!;
    const octave = letter === letter!.toUpperCase() ? 60 : 72;
    return { pitch: octave + LETTERS[letter!.toUpperCase()]! + (sharp ? 1 : 0), beats: Number(beats ?? 1) };
  });
}

const PIECES: [song: Song, level: Difficulty, text: string][] = [
  // From C to G, three to five notes.
  ['own', 1, 'C D E:2'],
  ['frere-jacques', 1, 'E F G:2'],
  ['own', 1, 'G E C:2'],
  ['frere-jacques', 1, 'C D E C'],
  ['twinkle', 1, 'C C G G'],
  ['ode', 1, 'E E F G'],
  ['ode', 1, 'G F E D'],
  ['own', 1, 'G E G E'],
  ['au-clair', 1, 'C E D D C:2'],
  ['own', 1, 'C D E F G:2'],
  // From C to C, five and six notes.
  ['own', 2, 'c B A G:2 C:2'],
  ['own', 2, 'C E G c G:2'],
  ['own', 2, 'G A B c G:2'],
  ['frere-jacques', 2, 'G:0.5 A:0.5 G:0.5 F:0.5 E C'],
  ['au-clair', 2, 'C C C D E:2 D:2'],
  ['own', 2, 'E G A G E C:2'],
  // Seven and eight notes, also with a black key.
  ['twinkle', 3, 'C C G G A A G:2'],
  ['twinkle', 3, 'G G F F E E D:2'],
  ['twinkle', 3, 'F F E E D D C:2'],
  ['ode', 3, 'C C D E D:1.5 C:0.5 C:2'],
  ['own', 3, 'G F# G A B A G:2'],
  ['own', 3, 'D E F# G A F# D:2'],
  ['ode', 3, 'E E F G G F E D'],
  ['frere-jacques', 3, 'C D E C C D E C'],
];

export const TUNES: Tune[] = PIECES.map(([song, level, text], index) => ({ id: `${song}-${index}`, song, level, notes: readTune(text) }));
export const tuneOf = (id: string) => TUNES.find((tune) => tune.id === id) ?? TUNES[0]!;

/** What can be read on this level. When the chosen songs have nothing for it, all of their pieces will do. */
export function tunesFor(songs: readonly Song[], level: Difficulty, most: number): Tune[] {
  const chosen = TUNES.filter(({ song }) => songs.length === 0 || songs.includes(song));
  const short = chosen.filter(({ notes }) => notes.length <= most);
  const fitting = (short.length > 0 ? short : chosen).filter((tune) => tune.level === level);
  return fitting.length > 0 ? fitting : short.length > 0 ? short : chosen;
}
