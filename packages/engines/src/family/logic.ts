import type { EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import { KINDS, type Kind } from './families.ts';
import { CIRCLES, ME, planFamily, type Circle, type FamilyRound } from './plan.ts';

const zFamilyConfig = z.object({
  /** Somebody glows and gets a word, or a word is said and somebody is found. */
  mode: z.enum(['name', 'find']).default('name'),
  /** What the families of the game may look like. */
  families: z.array(z.enum(KINDS)).max(KINDS.length).default(['parents']).transform((kinds): Kind[] => (kinds.length > 0 ? [...new Set(kinds)] : ['parents'])),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(20),
      circle: z.enum(CIRCLES),
      /** Also from the place of somebody else in the tree. */
      others: z.boolean(),
      choices: z.number().int().min(2).max(4),
    },
    {
      1: { rounds: 6, circle: 'near', others: false, choices: 3 },
      2: { rounds: 6, circle: 'wide', others: false, choices: 3 },
      3: { rounds: 8, circle: 'whole', others: true, choices: 3 },
    },
  ),
});
export type FamilyConfig = z.output<typeof zFamilyConfig>;
export type { FamilyRound };

export const family: EngineLogic<FamilyConfig, FamilyRound> = {
  id: 'family',
  version: '1.0.0',
  name: text('The family tree', 'L’arbre de la famille', 'شَجَرَةُ الْعَائِلَة'),
  description: text(
    'A family tree full of faces: name everybody, or find them, from the mother and the brother to the great-grandparents. Every language uses its own words for aunts, uncles and cousins.',
    'Un arbre plein de visages : nommez chacun, ou retrouvez-le, de la mère et du frère aux arrière-grands-parents. Chaque langue a ses propres mots pour les oncles, les tantes et les cousins.',
    'شجرة عائلة مليئة بالوجوه: يسمي الأطفال كل فرد أو يبحثون عنه، من الأم والأخ إلى الأجداد الكبار. وفي العربية يميزون العم من الخال، والعمة من الخالة.',
  ),
  schema: zFamilyConfig,

  createConfig: ({ catalog, preset }) => zFamilyConfig.parse(startingConfig('family', catalog, preset)),
  instructions: ({ mode, levels }, difficulty, round) => {
    if (round ? round.from !== ME : levels[difficulty].others) {
      return mode === 'name'
        ? text('Two people are glowing. What is one to the other?', 'Deux personnes brillent. Quel est leur lien ?', 'شَخْصَانِ يَلْمَعَانِ. مَا الْقَرَابَةُ بَيْنَهُمَا؟')
        : text('Listen well. Who are we looking for?', 'Écoute bien. Qui cherches-tu ?', 'لِنَسْتَمِعْ جَيِّدًا. عَمَّنْ نَبْحَثُ؟');
    }
    return mode === 'name'
      ? text('The star is you. Who is glowing?', 'L’étoile, c’est toi. Qui est-ce qui brille ?', 'النَّجْمَةُ هِيَ أَنَا. مَنْ يَلْمَعُ؟')
      : text('The star is you. Who are we looking for?', 'L’étoile, c’est toi. Qui cherches-tu ?', 'النَّجْمَةُ هِيَ أَنَا. عَمَّنْ نَبْحَثُ؟');
  },
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('Task', 'Consigne', 'المهمة'),
      options: [
        { value: 'name', label: text('Say who it is', 'Dire qui c’est', 'تسمية القريب') },
        { value: 'find', label: text('Find somebody in the tree', 'Trouver quelqu’un dans l’arbre', 'البحث عن القريب في الشجرة') },
      ],
      get: ({ mode }) => mode,
      set: (config, mode) => ({ ...config, mode: mode as FamilyConfig['mode'] }),
    },
    {
      id: 'families', type: 'multi',
      label: text('Families in this game', 'Familles de ce jeu', 'العائلات في هذه اللعبة'),
      help: text(
        'Choose what suits your class. With several, every new game brings one of them.',
        'Choisissez ce qui convient à votre classe. Si vous en cochez plusieurs, chaque partie en présente une.',
        'اختر ما يناسب صفك. إذا اخترت أكثر من عائلة، تظهر إحداها في كل لعبة جديدة.',
      ),
      options: [
        { value: 'parents', label: text('With a mother and a father', 'Avec une mère et un père', 'مع أم وأب') },
        { value: 'one', label: text('With one parent', 'Avec un seul parent', 'مع أحد الوالدين') },
        { value: 'grandparents', label: text('Growing up with grandparents', 'Chez les grands-parents', 'عند الجد والجدة') },
        { value: 'half', label: text('With half-brothers and half-sisters', 'Avec demi-frères et demi-sœurs', 'مع إخوة غير أشقاء') },
      ],
      get: ({ families }) => families,
      set: (config, families) => ({ ...config, families: families.length > 0 ? (families as Kind[]) : ['parents'] }),
    },
    {
      id: 'circle', type: 'choice', level: true,
      label: text('Relatives', 'Membres de la famille', 'الأقارب'),
      options: [
        { value: 'near', label: text('Parents, brothers, sisters, grandparents', 'Parents, frères, sœurs, grands-parents', 'الوالدان والإخوة والأجداد') },
        { value: 'wide', label: text('Also uncles, aunts and cousins', 'Aussi oncles, tantes et cousins', 'مع الأعمام والأخوال وأولادهم') },
        { value: 'whole', label: text('Also nieces, nephews and great-grandparents', 'Aussi nièces, neveux et arrière-grands-parents', 'مع أولاد الإخوة والأجداد الكبار') },
      ],
      get: (config, level) => config.levels[level].circle,
      set: (config, circle, level) => setLevel(config, level, { circle: circle as Circle }),
    },
    {
      id: 'others', type: 'toggle', level: true,
      label: text('Also ask what two others are to each other', 'Demander aussi le lien entre deux autres personnes', 'السؤال أيضًا عن القرابة بين شخصين آخرين'),
      get: (config, level) => config.levels[level].others,
      set: (config, others, level) => setLevel(config, level, { others }),
    },
    {
      id: 'choices', type: 'number', level: true, min: 2, max: 4,
      label: text('Words to choose from', 'Mots proposés', 'عدد الكلمات المعروضة'),
      visible: ({ mode }) => mode === 'name',
      get: (config, level) => config.levels[level].choices,
      set: (config, choices, level) => setLevel(config, level, { choices }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 20,
      label: text('Questions', 'Questions', 'عدد الأسئلة'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],
  validate: () => [],
  plan: planFamily,
  suggest: () => ({ ideas: [], missing: [] }),
};
