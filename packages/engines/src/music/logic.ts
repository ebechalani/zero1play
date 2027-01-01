import { forLevel, type Difficulty, type EngineLogic, type PlanContext, type Rng } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { targetsFor, text } from '../kit/pictures.ts';
import { countBeats, RHYTHMS } from './rhythm.ts';
import { linesFor, SONGS, songsFor, type Song } from './tunes.ts';

export const MUSIC_MODES = ['echo', 'free', 'names', 'read', 'rhythm'] as const;
export type MusicMode = (typeof MUSIC_MODES)[number];

const zLevel = {
  /** The most notes or beats of a round. */
  notes: z.number().int().min(2).max(8),
  rounds: z.number().int().min(1).max(12),
  /** All bars light up, names and colours are there. */
  help: z.boolean(),
  clefs: z.enum(['treble', 'bass', 'both']),
};
type LevelConfig = z.output<z.ZodObject<typeof zLevel>>;
type Levels = Record<Difficulty, LevelConfig>;

const levels = (notes: [number, number, number], rounds: [number, number, number], help: [boolean, boolean, boolean], hardest: LevelConfig['clefs'] = 'treble'): Levels => ({
  1: { notes: notes[0], rounds: rounds[0], help: help[0], clefs: 'treble' },
  2: { notes: notes[1], rounds: rounds[1], help: help[1], clefs: 'treble' },
  3: { notes: notes[2], rounds: rounds[2], help: help[2], clefs: hardest },
});
/** What fits one way to play would be too much or too little for another. */
const LEVELS: Record<MusicMode, Levels> = {
  echo: levels([3, 5, 7], [4, 4, 4], [true, true, false]),
  free: levels([8, 8, 8], [1, 1, 1], [true, true, true]),
  names: levels([2, 3, 4], [4, 4, 5], [true, false, false], 'both'),
  read: levels([5, 6, 8], [4, 4, 4], [true, false, false]),
  rhythm: levels([4, 6, 8], [4, 5, 5], [true, true, true]),
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const modeOf = (value: unknown): MusicMode => (isRecord(value) && MUSIC_MODES.includes(value.mode as MusicMode) ? (value.mode as MusicMode) : 'echo');

const shape = (mode: MusicMode) =>
  z.object({
    mode: z.enum(MUSIC_MODES).default('echo'),
    /** Which songs are read. None: all of them. */
    songs: z.array(z.enum(SONGS)).max(SONGS.length).default([]),
    levels: zLevels(zLevel, LEVELS[mode]),
  });
const SHAPES = Object.fromEntries(MUSIC_MODES.map((mode) => [mode, shape(mode)])) as Record<MusicMode, ReturnType<typeof shape>>;
export type MusicConfig = z.output<ReturnType<typeof shape>>;
/** Every way to play has its own usual numbers, so the way is looked at first. */
export const zMusicConfig: z.ZodType<MusicConfig> = z.unknown().transform((value, ctx): MusicConfig => {
  const read = SHAPES[modeOf(value)].safeParse(value);
  if (read.success) return read.data;
  for (const issue of read.error.issues) ctx.addIssue({ code: 'custom', message: issue.message, path: issue.path });
  return z.NEVER;
});

/** What there is to play on, when nothing is asked. */
const PIANOS = { 1: 'small', 2: 'named', 3: 'studio' } as const satisfies Record<Difficulty, string>;

/** Plain data only. Pitches count semitones: 60 is middle C. */
export type MusicRound =
  | { mode: 'echo'; bars: number[]; tune: number[]; /** How long it is at first. It grows while all goes well. */ start: number; /** So many notes light up. */ lights: number }
  | { mode: 'free'; /** Eight keys, eight keys with names and black ones, or two octaves with six instruments and a recorder. */ piano: (typeof PIANOS)[Difficulty] }
  | { mode: 'names'; clef: 'treble' | 'bass'; pitches: number[]; choices: number[]; help: boolean }
  | { mode: 'read'; tuneId: string; help: boolean; /** With the last line of a song: all lines that were played, to hear them together. */ song?: string[] }
  | { mode: 'rhythm'; pattern: string };
export type RoundOf<Mode extends MusicMode> = Extract<MusicRound, { mode: Mode }>;

/* ---------- Rounds ---------- */

/** Four bars that differ a lot, six that sound good in any order, and the whole scale. */
const BARS: Record<Difficulty, number[]> = { 1: [60, 64, 67, 72], 2: [60, 62, 64, 67, 69, 72], 3: [60, 62, 64, 65, 67, 69, 71, 72] };
/** The shortest tune of the first round. */
const FIRST: Record<Difficulty, number> = { 1: 2, 2: 2, 3: 3 };
/** On the hardest level only so many notes light up. The others have to be heard. */
const LIGHTS = 2;

/** A tune that can be sung: mostly small steps, and never the same note three times. */
function inventTune(rng: Rng, bars: readonly number[], length: number): number[] {
  const tune = [rng.int(0, bars.length - 1)];
  while (tune.length < length) {
    const [before, last] = [tune.at(-2), tune.at(-1)!];
    const next = bars.map((_, index) => index).filter((index) => Math.abs(index - last) <= 3 && !(index === last && (tune.length === 1 || before === last)));
    // Neighbours come more often than leaps.
    tune.push(rng.pick(next.flatMap((index) => (Math.abs(index - last) === 1 ? [index, index] : [index]))));
  }
  return tune.map((index) => bars[index]!);
}

function planEcho(rng: Rng, count: number, difficulty: Difficulty, { notes, help }: LevelConfig): RoundOf<'echo'>[] {
  const first = Math.min(FIRST[difficulty], notes);
  return Array.from({ length: count }, (_, index) => {
    // The first round is short, and the last one as long as the level allows.
    const share = count === 1 ? 1 : index / (count - 1);
    const most = Math.max(Math.min(first + 1, notes), Math.round(first + (notes - first) * share));
    return { mode: 'echo', bars: BARS[difficulty], tune: inventTune(rng, BARS[difficulty], most), start: Math.max(first, most - 2), lights: help ? most : Math.min(LIGHTS, most) };
  });
}

/** The white keys that are asked for, as far as they fit on the staff with one line to help. */
const FIVE = [60, 62, 64, 65, 67];
const OCTAVE = [...FIVE, 69, 71, 72];
const POOLS = { treble: { 1: FIVE, 2: OCTAVE, 3: [...OCTAVE, 74, 76, 77, 79] }, bass: { 1: [48, 50, 52, 53, 55], 2: [48, 50, 52, 53, 55, 57, 59, 60], 3: [43, 45, 47, 48, 50, 52, 53, 55, 57, 59, 60] } };

function planNames(rng: Rng, count: number, difficulty: Difficulty, { notes, help, clefs }: LevelConfig): RoundOf<'names'>[] {
  const bags = { treble: [] as number[], bass: [] as number[] };
  return Array.from({ length: count }, (_, index) => {
    const clef = clefs === 'both' ? (index % 2 === 0 ? 'treble' : 'bass') : clefs;
    const pool = POOLS[clef][difficulty];
    const pitches: number[] = [];
    while (pitches.length < notes) {
      // Every note comes up once before any comes up twice, and never twice in a row.
      if (bags[clef].length === 0) bags[clef] = rng.shuffle(pool);
      const at = bags[clef].findIndex((pitch) => pitch !== pitches.at(-1));
      pitches.push(...(at < 0 ? [rng.pick(pool.filter((pitch) => pitch !== pitches.at(-1)))] : bags[clef].splice(at, 1)));
    }
    return { mode: 'names', clef, pitches, choices: difficulty === 1 ? POOLS[clef][1] : OCTAVE.slice(0, 7), help };
  });
}

/** Whole songs, one line in every round. */
function planRead(config: MusicConfig, { rng, rules, difficulty }: PlanContext, count: number, { notes, help }: LevelConfig): RoundOf<'read'>[] {
  const songs = songsFor(config.songs, difficulty, notes);
  const order = rules.shuffle ? rng.shuffle(songs) : songs;
  const rounds: RoundOf<'read'>[] = [];
  for (let i = 0; rounds.length < count; i++) {
    const lines = linesFor(order[i % order.length]!, count - rounds.length).map(({ id }) => id);
    lines.forEach((tuneId, at) => rounds.push({ mode: 'read', tuneId, help, ...(at > 0 && at === lines.length - 1 && { song: lines }) }));
  }
  return rounds;
}

function planRhythm({ rng, rules, difficulty }: PlanContext, count: number, { notes }: LevelConfig): RoundOf<'rhythm'>[] {
  // When a teacher allows only a few beats, the rhythms of an easier level are short enough.
  const levels = ([3, 2, 1] as const).filter((level) => level <= difficulty);
  const short = levels.map((level) => RHYTHMS[level].filter((pattern) => countBeats(pattern) <= notes)).find(({ length }) => length > 0);
  const chosen = targetsFor(rng, short ?? ['LL'], count, rules.shuffle);
  if (rules.shuffle) chosen.sort((a, b) => countBeats(a) - countBeats(b) || a.length - b.length);
  return chosen.map((pattern) => ({ mode: 'rhythm', pattern }));
}

/* ---------- Settings ---------- */

const NAMES: Record<MusicMode, ReturnType<typeof text>> = {
  echo: text('Play back a tune', 'Rejouer une mélodie', 'إعادة عزف لحن'),
  free: text('Play the piano freely', 'Jouer librement du piano', 'عزف حر على البيانو'),
  names: text('Name the notes', 'Nommer les notes', 'تسمية النوتات'),
  read: text('Read and play', 'Lire et jouer', 'القراءة والعزف'),
  rhythm: text('Play back a rhythm', 'Rejouer un rythme', 'إعادة إيقاع'),
};
const SONG_NAMES: Record<Song, ReturnType<typeof text>> = {
  'frere-jacques': text('Frère Jacques', 'Frère Jacques', 'فرير جاك'),
  twinkle: text('Twinkle, Twinkle, Little Star', 'Ah ! vous dirai-je, maman', 'النجمة الصغيرة (Twinkle, Twinkle)'),
  'au-clair': text('Au clair de la lune', 'Au clair de la lune', 'في ضوء القمر (Au clair de la lune)'),
  ode: text('Ode to Joy', 'L’Hymne à la joie', 'نشيد الفرح'),
  own: text('Little tunes made for this game', 'Petits airs écrits pour ce jeu', 'ألحان قصيرة من تأليفنا'),
};

export const music: EngineLogic<MusicConfig, MusicRound> = {
  id: 'music',
  version: '1.0.0',
  name: text('Make music', 'Faisons de la musique', 'لِنَعْزِفِ الْمُوسِيقَى'),
  description: text('Hear, play and read music.', 'Écouter, jouer et lire de la musique.', 'سماع الموسيقى وعزفها وقراءتها.'),
  schema: zMusicConfig,

  createConfig: ({ catalog, preset }) => zMusicConfig.parse(startingConfig('music', catalog, preset)),
  instructions: ({ mode }) =>
    ({
      echo: text('Listen, then play the same.', 'Écoute, puis rejoue la mélodie.', 'نَسْتَمِعُ إِلَى اللَّحْنِ، ثُمَّ نَعْزِفُهُ.'),
      free: text('Play what you like!', 'Joue ce que tu veux !', 'لِنَعْزِفْ مَا نُحِبُّ!'),
      names: text('What is this note called?', 'Comment s’appelle cette note ?', 'مَا اسْمُ هٰذِهِ النُّوتَةِ؟'),
      read: text('Play one note after the other.', 'Joue les notes, l’une après l’autre.', 'نَعْزِفُ نُوتَةً بَعْدَ نُوتَة.'),
      rhythm: text('Listen, then drum the same.', 'Écoute, puis refais le rythme.', 'نَسْتَمِعُ إِلَى الْإِيقَاعِ، ثُمَّ نَقْرَعُهُ.'),
    })[mode],
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('What children do', 'Ce que font les enfants', 'ما يفعله الأطفال'),
      options: MUSIC_MODES.map((value) => ({ value, label: NAMES[value] })),
      get: (config) => config.mode,
      // The numbers of one way to play make no sense in another.
      set: (config, value) => ({ ...config, mode: value as MusicMode, levels: LEVELS[value as MusicMode] }),
    },
    {
      id: 'notes', type: 'number', level: true, min: 2, max: 8,
      label: text('Most notes in a round', 'Nombre maximal de notes par manche', 'أكبر عدد من النوتات في الجولة'),
      visible: ({ mode }) => mode !== 'free',
      get: (config, level) => config.levels[level].notes,
      set: (config, notes, level) => setLevel(config, level, { notes }),
    },
    {
      id: 'help', type: 'toggle', level: true,
      label: text('Help for the eyes', 'Aide pour les yeux', 'مساعدة للعين'),
      help: text('All bars light up, and notes have colours and names.', 'Toutes les lames s’allument, les notes ont des couleurs et des noms.', 'تضيء كل القضبان، وتكون للنوتات ألوان وأسماء.'),
      visible: ({ mode }) => mode === 'echo' || mode === 'names' || mode === 'read',
      get: (config, level) => config.levels[level].help,
      set: (config, help, level) => setLevel(config, level, { help }),
    },
    {
      id: 'clefs', type: 'choice', level: true,
      label: text('Clef', 'Clé', 'المفتاح الموسيقي'),
      options: [
        { value: 'treble', label: text('Treble clef', 'Clé de sol', 'مفتاح صول') },
        { value: 'bass', label: text('Bass clef', 'Clé de fa', 'مفتاح فا') },
        { value: 'both', label: text('Both in turn', 'Les deux, tour à tour', 'الاثنان بالتناوب') },
      ],
      visible: ({ mode }) => mode === 'names',
      get: (config, level) => config.levels[level].clefs,
      set: (config, value, level) => setLevel(config, level, { clefs: value as LevelConfig['clefs'] }),
    },
    {
      id: 'songs', type: 'multi',
      label: text('Songs', 'Chansons', 'الأغاني'),
      help: text('Choose none to play all of them.', 'Sans choix, toutes sont jouées.', 'من دون اختيار تُعزف كلها.'),
      options: SONGS.map((value) => ({ value, label: SONG_NAMES[value] })),
      visible: ({ mode }) => mode === 'read',
      get: (config) => config.songs,
      set: (config, songs) => ({ ...config, songs: songs as Song[] }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 12, advanced: true,
      label: text('Rounds', 'Manches', 'الجولات'),
      visible: ({ mode }) => mode !== 'free',
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],
  validate: () => [],
  plan: (config, ctx) => {
    const { rng, rules, difficulty } = ctx;
    const level = forLevel(config.levels, difficulty);
    const count = rules.rounds ?? level.rounds;
    if (config.mode === 'free') return Array.from({ length: count }, () => ({ mode: 'free' as const, piano: PIANOS[difficulty] }));
    if (config.mode === 'names') return planNames(rng, count, difficulty, level);
    if (config.mode === 'read') return planRead(config, ctx, count, level);
    if (config.mode === 'rhythm') return planRhythm(ctx, count, level);
    return planEcho(rng, count, difficulty, level);
  },
  suggest: () => ({ ideas: [], missing: [] }),
  printable: ({ mode }) => mode === 'names' || mode === 'read',
  help: ({ mode }) => (mode === 'free' ? 'none' : 'answer'),
};
