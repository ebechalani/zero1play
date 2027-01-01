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

/** Every song in its lines, in the order in which they are sung. The last line ends it well. */
const LINES: [song: Song, level: Difficulty, lines: string[]][] = [
  // From C to A, three to five notes.
  ['twinkle', 1, ['C C G G', 'A A G:2', 'F F E E', 'D D C:2']],
  ['ode', 1, ['E E F G', 'G F E D', 'C C D E', 'D:1.5 C:0.5 C:2']],
  ['frere-jacques', 1, ['C D E C', 'C D E C', 'E F G:2', 'E F G:2']],
  ['own', 1, ['C E G:2', 'G F E:2', 'C E G E', 'F D C:2']],
  // From C to C, five and six notes.
  ['au-clair', 2, ['C C C D E:2 D:2', 'C E D D C:2', 'C C C D E:2 D:2', 'C E D D C:2']],
  ['frere-jacques', 2, ['C D E C', 'C D E C', 'E F G:2', 'E F G:2', 'G:0.5 A:0.5 G:0.5 F:0.5 E C', 'G:0.5 A:0.5 G:0.5 F:0.5 E C']],
  ['own', 2, ['C E G E c:2 G:2', 'A G F E D:4', 'C E G E c:2 G:2', 'A G F D C:4']],
  // Seven and eight notes, also with a black key.
  ['twinkle', 3, ['C C G G A A G:2', 'F F E E D D C:2', 'G G F F E E D:2', 'G G F F E E D:2', 'C C G G A A G:2', 'F F E E D D C:2']],
  ['ode', 3, ['E E F G G F E D', 'C C D E E:1.5 D:0.5 D:2', 'E E F G G F E D', 'C C D E D:1.5 C:0.5 C:2']],
  ['frere-jacques', 3, ['C D E C C D E C', 'E F G:2 E F G:2', 'G:0.5 A:0.5 G:0.5 F:0.5 E C', 'G:0.5 A:0.5 G:0.5 F:0.5 E C']],
  ['own', 3, ['D F# A A G:2 E:2', 'E G B B A F# A:2', 'D F# A A G:2 E:2', 'G F# E A F# E D:2']],
];

/** All lines of all songs. */
export const TUNES: Tune[] = LINES.flatMap(([song, level, lines]) => lines.map((line, index) => ({ id: `${song}-${level}-${index + 1}`, song, level, notes: readTune(line) })));
export const tuneOf = (id: string) => TUNES.find((tune) => tune.id === id) ?? TUNES[0]!;

/** The songs of a level, each with its lines. When the chosen ones have nothing for it, all of their lines will do. */
export function songsFor(songs: readonly Song[], level: Difficulty, most: number): Tune[][] {
  const all = LINES.map(([song, level]) => TUNES.filter((tune) => tune.song === song && tune.level === level)).filter(([line]) => songs.length === 0 || songs.includes(line!.song));
  const short = all.filter((lines) => lines.every(({ notes }) => notes.length <= most));
  const fitting = short.filter(([line]) => line!.level === level);
  if (fitting.length > 0) return fitting;
  if (short.length > 0) return short;
  const single = all.flat().filter(({ notes }) => notes.length <= most);
  // Nothing is as short as the teacher wishes. Then the shortest lines come nearest to it.
  const least = Math.min(...all.flat().map(({ notes }) => notes.length));
  return (single.length > 0 ? single : all.flat().filter(({ notes }) => notes.length === least)).map((line) => [line]);
}

/** The beginning of a song, and always its last line, so that it ends where it should. */
export const linesFor = (lines: readonly Tune[], count: number): Tune[] => (lines.length <= count ? [...lines] : [...lines.slice(0, count - 1), lines.at(count === 1 ? 0 : -1)!]);
