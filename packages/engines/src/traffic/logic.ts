import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

export const SIZES = ['small', 'middle', 'great'] as const;
/** `greatest`: only the harder half of the great ones. */
const CHOICES = [...SIZES, 'greatest'] as const;
type JamSize = (typeof CHOICES)[number];
/** So many car parks there are of each size, from the easiest to the hardest. They are in `jams.ts`, which only the stage reads. */
export const PER_SIZE = 24;
const TOTAL = SIZES.length * PER_SIZE;

/** Where the car park is. It only looks different. */
const AROUND = ['garden', 'beach', 'city'] as const;
export type Around = (typeof AROUND)[number];

const zTrafficConfig = z.object({
  around: z.enum(AROUND).default('garden'),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(10),
      /** Moves of the shortest way: 2 to 6, 7 to 12, 13 to 22, or 16 to 22. */
      size: z.enum(CHOICES),
      /** Shows how many moves were made, and how few are enough. */
      count: z.boolean(),
    },
    {
      1: { rounds: 5, size: 'small', count: false },
      2: { rounds: 4, size: 'middle', count: true },
      3: { rounds: 3, size: 'great', count: true },
    },
  ),
});
export type TrafficConfig = z.output<typeof zTrafficConfig>;

/** Plain data only. */
export interface TrafficRound {
  /** Its place in the list of all car parks. */
  jam: number;
  /** Turned upside down, so that the same car park looks new. The gate stays on the right. */
  isMirrored: boolean;
  count: boolean;
}

export const traffic: EngineLogic<TrafficConfig, TrafficRound> = {
  id: 'traffic',
  version: '1.0.0',
  name: text('Traffic jam', 'L’embouteillage', 'زَحْمَةُ السَّيْر'),
  description: text(
    'A full car park seen from above. Cars and lorries only drive forwards and backwards, and children move them until the red taxi can get out.',
    'Un parking bondé vu d’en haut. Les voitures et les camions ne font qu’avancer et reculer, et les enfants les déplacent jusqu’à ce que le taxi rouge puisse sortir.',
    'موقف سيارات مزدحم يُرى من الأعلى. السيارات والشاحنات تسير إلى الأمام وإلى الخلف فقط، ويحركها الأطفال حتى يخرج التاكسي الأحمر.',
  ),
  schema: zTrafficConfig,

  createConfig: ({ catalog, preset }) => zTrafficConfig.parse(startingConfig('traffic', catalog, preset)),
  instructions: () => text('Make way for the red taxi!', 'Fais de la place pour le taxi rouge !', 'لِنَفْتَحِ الطَّرِيقَ لِلتَّاكْسِي الْأَحْمَر!'),
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'around', type: 'choice',
      label: text('Where the car park is', 'Où se trouve le parking', 'مكان الموقف'),
      options: [
        { value: 'garden', label: text('In a garden', 'Dans un jardin', 'في حديقة') },
        { value: 'beach', label: text('At the beach', 'À la plage', 'على الشاطئ') },
        { value: 'city', label: text('In the city', 'En ville', 'في المدينة') },
      ],
      get: ({ around }) => around,
      set: (config, around) => ({ ...config, around: around as Around }),
    },
    {
      id: 'size', type: 'choice', level: true,
      label: text('Traffic', 'Circulation', 'الازدحام'),
      help: text('This is how many moves it takes to get out without a detour.', 'Le nombre de coups pour sortir sans aucun détour.', 'عدد الحركات اللازمة للخروج من دون أي حركة زائدة.'),
      options: [
        { value: 'small', label: text('A few cars: 2 to 6 moves', 'Quelques voitures : 2 à 6 coups', 'سيارات قليلة: من 2 إلى 6 حركات') },
        { value: 'middle', label: text('Quite full: 7 to 12 moves', 'Bien rempli : 7 à 12 coups', 'موقف مزدحم: من 7 إلى 12 حركة') },
        { value: 'great', label: text('A great jam: 13 to 22 moves', 'Grand embouteillage : 13 à 22 coups', 'زحمة كبيرة: من 13 إلى 22 حركة') },
        { value: 'greatest', label: text('Only the greatest jams: 16 to 22 moves', 'Seulement les plus grands : 16 à 22 coups', 'أكبر الزحمات فقط: من 16 إلى 22 حركة') },
      ],
      get: (config, level) => config.levels[level].size,
      set: (config, size, level) => setLevel(config, level, { size: size as JamSize }),
    },
    {
      id: 'count', type: 'toggle', level: true,
      label: text('Count the moves', 'Compter les coups', 'عد الحركات'),
      help: text('A sign shows the moves that were made, and how few are enough.', 'Un panneau montre les coups joués et le plus petit nombre possible.', 'لوحة تعرض عدد الحركات وأقل عدد يكفي.'),
      get: (config, level) => config.levels[level].count,
      set: (config, count, level) => setLevel(config, level, { count }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 10,
      label: text('Car parks', 'Parkings', 'عدد المواقف'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],
  validate: () => [],
  plan: ({ levels }, { rng, difficulty, rules }) => {
    const { rounds, size, count } = forLevel(levels, difficulty);
    const total = rules.rounds ?? rounds;
    // Every round takes one of the next few, so the car parks get harder and never come twice.
    // Whoever wants many of the greatest gets a few that are a little smaller, instead of one twice.
    const choice = size === 'greatest' ? Math.max(PER_SIZE / 2, total) : PER_SIZE;
    const first = size === 'greatest' ? TOTAL - choice : SIZES.indexOf(size) * PER_SIZE;
    const at = (round: number) => first + Math.floor((round * choice) / total);
    return Array.from({ length: total }, (_, round) => ({ jam: rng.int(at(round), at(round + 1) - 1), isMirrored: rng.int(0, 1) === 1, count }));
  },
  suggest: () => ({ ideas: [], missing: [] }),
  help: () => 'answer',
  printable: () => false,
};
