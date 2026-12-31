import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, targetsFor, text, tooFew } from '../kit/pictures.ts';
import { drawTasks, numbersAround, wished, type Wish, type Wishes } from './tasks.ts';

export const SHARE_MODES = ['deal', 'how-many'] as const;
const WISHES = ['none', 'birthday', 'all'] as const;

/** The friends who can come to the table. They are drawn in `Friend.tsx`. */
export const FRIENDS = ['bear', 'rabbit', 'frog', 'chick', 'elephant', 'mouse', 'cat', 'panda'] as const;
export type FriendId = (typeof FRIENDS)[number];

export const FEWEST_FRIENDS = 2;
export const MOST_FRIENDS = 6;
export const MOST_THINGS = 50;

const zShareConfig = z.object({
  /** What is shared. */
  items: zIds(),
  /** Put the things on the plates, or say first how many each one gets. */
  mode: z.enum(SHARE_MODES).default('deal'),
  /** The number on every plate. */
  counts: z.boolean().default(true),
  levels: zLevels(
    {
      friends: z.number().int().min(FEWEST_FRIENDS).max(MOST_FRIENDS),
      most: z.number().int().min(4).max(MOST_THINGS),
      hasRest: z.boolean(),
      wishes: z.enum(WISHES),
      hasSum: z.boolean(),
      choices: z.number().int().min(2).max(5),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { friends: 3, most: 9, hasRest: false, wishes: 'none', hasSum: false, choices: 3, rounds: 4 },
      2: { friends: 5, most: 20, hasRest: true, wishes: 'none', hasSum: false, choices: 4, rounds: 5 },
      3: { friends: 6, most: 36, hasRest: true, wishes: 'all', hasSum: true, choices: 5, rounds: 5 },
    },
  ),
});
export type ShareConfig = z.output<typeof zShareConfig>;

export interface ShareRound {
  mode: ShareConfig['mode'];
  resourceId: string;
  /** Who sits at the table, from left to right. */
  friends: FriendId[];
  /** All things together. */
  count: number;
  /** What everybody gets who has no wish. */
  each: number;
  /** What each friend gets in the end. */
  shares: number[];
  rest: number;
  /** There is a jar for what is left over, also when nothing will be left. */
  hasJar: boolean;
  wish: Wish | null;
  /** "How many does each one get?" Numbers to choose from. Empty where things are dealt out by hand. */
  choices: number[];
  /** "And how many are left?" Empty without a jar. */
  restChoices: number[];
  hasSum: boolean;
  /** Places the things the same way every time. */
  seed: number;
}

const EQUALLY = text('Share them so that everybody gets the same.', 'Partage pour que chacun en ait autant.', 'نُوَزِّعُهَا بِالتَّسَاوِي عَلَى الْجَمِيع.');
const SHARED_KINDS = ['object', 'animal', 'shape', 'symbol'];

export const share: EngineLogic<ShareConfig, ShareRound> = {
  id: 'share',
  version: '1.0.0',
  name: text('Sharing', 'Le partage', 'التَّقْسِيم'),
  description: text(
    'Share things fairly among friends, also with a rest or a special wish.',
    'Partager des objets équitablement entre amis, aussi avec un reste ou un souhait particulier.',
    'تقسيم الأشياء بالتساوي بين الأصدقاء، ومع باقٍ أو طلب خاص أيضًا.',
  ),
  schema: zShareConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zShareConfig.parse({ ...startingConfig('share', catalog, preset), items: resources.filter(({ kind }) => SHARED_KINDS.includes(kind)).map(({ id }) => id) }),
  instructions: ({ mode, levels }, difficulty) => {
    if (mode === 'how-many') return text('How many does each one get?', 'Combien chacun en reçoit-il ?', 'كَمْ يَأْخُذُ كُلُّ وَاحِد؟');
    const { wishes } = forLevel(levels, difficulty);
    if (wishes === 'none') return EQUALLY;
    if (wishes === 'birthday') return text('The same for everybody, and a little more for the birthday child!', 'Autant pour chacun, et un peu plus pour l’enfant qui fête son anniversaire !', 'لِلْجَمِيعِ الْعَدَدُ نَفْسُهُ، وَلِصَاحِبِ الْعِيدِ زِيَادَة!');
    return text('Share fairly, and look out for special wishes.', 'Partage bien, et regarde s’il y a un souhait spécial.', 'نُوَزِّعُ بِالتَّسَاوِي، وَنَنْظُرُ إِنْ كَانَ لِأَحَدٍ طَلَبٌ خَاصّ.');
  },
  resourceIds: ({ items }) => items,

  slots: [
    {
      id: 'items',
      label: text('Things to share', 'Objets à partager', 'أشياء للتقسيم'),
      help: text('Each round uses one of these pictures.', 'Chaque manche utilise une de ces images.', 'تستخدم كل جولة إحدى هذه الصور.'),
      kinds: ['object', 'animal', 'shape', 'symbol'],
      min: 1,
      max: 40,
      get: ({ items }) => items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('What children do', 'Ce que font les enfants', 'ما يفعله الأطفال'),
      options: [
        { value: 'deal', label: text('Put the things on the plates', 'Poser les objets dans les assiettes', 'وضع الأشياء في الصحون') },
        { value: 'how-many', label: text('Say first how many each one gets', 'Dire d’abord combien chacun en reçoit', 'تحديد حصة كل واحد أولًا') },
      ],
      get: ({ mode }) => mode,
      set: (config, value) => ({ ...config, mode: value as ShareConfig['mode'] }),
    },
    {
      id: 'friends', type: 'number', level: true, min: FEWEST_FRIENDS, max: MOST_FRIENDS,
      label: text('Friends at the table, at most', 'Nombre maximal d’amis à table', 'أكبر عدد من الأصدقاء حول الطاولة'),
      get: ({ levels }, level) => levels[level].friends,
      set: (config, friends, level) => setLevel(config, level, { friends }),
    },
    {
      id: 'most', type: 'number', level: true, min: 4, max: MOST_THINGS,
      label: text('Things to share, at most', 'Nombre maximal d’objets à partager', 'أكبر عدد من الأشياء'),
      get: ({ levels }, level) => levels[level].most,
      set: (config, most, level) => setLevel(config, level, { most }),
    },
    {
      id: 'hasRest', type: 'toggle', level: true,
      label: text('Something may be left over', 'Il peut y avoir un reste', 'قد يبقى شيء'),
      help: text('What is not enough for everybody goes into a jar.', 'Ce qui ne suffit pas pour tout le monde va dans un bocal.', 'ما لا يكفي الجميع يوضع في مرطبان.'),
      get: ({ levels }, level) => levels[level].hasRest,
      set: (config, hasRest, level) => setLevel(config, level, { hasRest }),
    },
    {
      id: 'wishes', type: 'choice', level: true,
      label: text('Special wishes', 'Souhaits particuliers', 'طلبات خاصة'),
      visible: ({ mode }) => mode === 'deal',
      options: [
        { value: 'none', label: text('None: the same for everybody', 'Aucun : autant pour chacun', 'لا طلبات: العدد نفسه للجميع') },
        { value: 'birthday', label: text('The birthday child gets some more', 'L’enfant qui fête son anniversaire en reçoit plus', 'صاحب عيد الميلاد يأخذ أكثر') },
        { value: 'all', label: text('Some more, twice as many, or fewer', 'Quelques-uns de plus, le double, ou moins', 'زيادة، أو الضعف، أو أقل') },
      ],
      get: ({ levels }, level) => levels[level].wishes,
      set: (config, value, level) => setLevel(config, level, { wishes: value as Wishes }),
    },
    {
      id: 'hasSum', type: 'toggle', level: true,
      label: text('Write the division', 'Écrire la division', 'كتابة عملية القسمة'),
      visible: ({ mode }) => mode === 'how-many',
      get: ({ levels }, level) => levels[level].hasSum,
      set: (config, hasSum, level) => setLevel(config, level, { hasSum }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 20,
      label: text('Rounds', 'Manches', 'الجولات'),
      get: ({ levels }, level) => levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
    {
      id: 'counts', type: 'toggle', advanced: true,
      label: text('Show the number on every plate', 'Afficher le nombre sur chaque assiette', 'إظهار العدد على كل صحن'),
      visible: ({ mode }) => mode === 'deal',
      get: ({ counts }) => counts,
      set: (config, counts) => ({ ...config, counts }),
    },
    {
      id: 'choices', type: 'number', level: true, advanced: true, min: 2, max: 5,
      label: text('Numbers to choose from', 'Nombres proposés', 'الأعداد المعروضة'),
      visible: ({ mode }) => mode === 'how-many',
      get: ({ levels }, level) => levels[level].choices,
      set: (config, choices, level) => setLevel(config, level, { choices }),
    },
  ],

  validate: ({ items }, ctx) => tooFew(items, ctx, 1),
  plan: ({ items, mode, levels }, ctx) => {
    const { rng, rules, difficulty } = ctx;
    const things = available(items, ctx);
    if (things.length === 0) return [];
    const level = forLevel(levels, difficulty);
    const rounds = rules.rounds ?? level.rounds;
    const pictures = targetsFor(rng, things, rounds, rules.shuffle);
    const isAsking = mode === 'how-many';
    return drawTasks(rng, rounds, isAsking ? 'none' : level.wishes, level).map(({ friends, each, rest, wish, count }, i): ShareRound => {
      const friend = rng.int(0, friends - 1);
      const plates = Array.from({ length: friends }, () => each);
      return {
        mode,
        resourceId: pictures[i].id,
        friends: rng.sample(FRIENDS, friends),
        count,
        each,
        shares: plates.map((share, at) => (at === friend ? wished(share, wish) : share)),
        rest,
        hasJar: level.hasRest,
        wish: wish && { ...wish, friend },
        choices: isAsking ? numbersAround(rng, each, level.choices, 1, each + 2) : [],
        restChoices: isAsking && level.hasRest ? numbersAround(rng, rest, level.choices, 0, friends) : [],
        hasSum: isAsking && level.hasSum,
        seed: rng.int(1, 2 ** 31 - 1),
      };
    });
  },

  suggest: ({ resources, catalog }) => {
    const things = resources.filter(({ kind }) => ['object', 'animal', 'shape'].includes(kind));
    if (things.length === 0) return { ideas: [], missing: [] };
    const config = (preset: Partial<ShareConfig>) => share.createConfig({ resources: things, catalog, preset }) as unknown as Record<string, unknown>;
    const reason = text('Any picture can be shared out.', 'On peut partager n’importe quelle image.', 'يمكن تقسيم أي صورة.');
    return {
      ideas: [
        { id: 'share:deal', templateId: 'share-fairly', engineId: 'share', title: text('The same for everybody', 'Autant pour chacun', 'بِالتَّسَاوِي لِلْجَمِيع'), reason, config: config({ mode: 'deal' }), score: 0.45 },
        { id: 'share:how-many', templateId: 'how-many-for-each', engineId: 'share', title: text('How many for each?', 'Combien pour chacun ?', 'كَمْ لِكُلِّ وَاحِد؟'), reason, config: config({ mode: 'how-many' }), score: 0.35 },
      ],
      missing: [],
    };
  },
  // What is shared does not matter for learning to share, so a theme may change it.
  retheme: (config, objectIds) => (objectIds.length > 0 ? { ...config, items: objectIds.slice(0, 40) } : null),
};
