import { forLevel, type EngineLogic, type PlanContext, type Resource } from '@zero1/core';
import { LEVEL_NAMES } from '@zero1/i18n/levels.ts';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { allNamed, available, isPicture, missingNames, nameIssues, text, tooFew, uniqueByName } from '../kit/pictures.ts';
import { dealPairs, shareAName } from './pairs.ts';

export const MEMORY_PAIRINGS = ['same', 'shadow', 'word'] as const;
export const zMemoryConfig = z.object({
  items: zIds(),
  /** What makes a pair: the same picture twice, a picture and its shadow, or a picture and its word. */
  pairing: z.enum(MEMORY_PAIRINGS).default('same'),
  /** Show all cards for a moment before they turn over. */
  peek: z.boolean().default(true),
  levels: zLevels(
    { pairs: z.number().int().min(2).max(12), rounds: z.number().int().min(1).max(10) },
    { 1: { pairs: 3, rounds: 2 }, 2: { pairs: 6, rounds: 1 }, 3: { pairs: 8, rounds: 1 } },
  ),
});
export type MemoryConfig = z.output<typeof zMemoryConfig>;

export interface MemoryCard {
  key: string;
  /** Two cards with the same pair belong together. */
  resourceId: string;
  face: 'picture' | 'shadow' | 'word';
}
export interface MemoryRound {
  cards: MemoryCard[];
  peek: boolean;
}

const SECOND_FACE = { same: 'picture', shadow: 'shadow', word: 'word' } as const;

/** The pictures that can become pairs. A word that fits two of them would be no fun. */
function usable({ items, pairing }: MemoryConfig, ctx: Pick<PlanContext, 'resource' | 'lang'>): Resource[] {
  const pictures = available(items, ctx);
  return pairing === 'word' ? uniqueByName(allNamed(pictures, ctx.lang), ctx.lang) : pictures;
}

export const memory: EngineLogic<MemoryConfig, MemoryRound> = {
  id: 'memory',
  version: '1.0.0',
  name: text('Memory', 'Jeu de mémoire', 'لُعْبَةُ الذَّاكِرَة'),
  description: text('Turn over two cards and find the pairs.', 'Retourner deux cartes et trouver les paires.', 'اقلب بطاقتين وابحث عن المتشابهتين.'),
  schema: zMemoryConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zMemoryConfig.parse({ ...startingConfig('memory', catalog, preset), items: resources.filter(isPicture).map((resource) => resource.id) }),
  instructions: ({ pairing }) =>
    ({
      same: text('Find the two cards that are the same.', 'Trouve les deux cartes identiques.', 'نَبْحَثُ عَنِ الْبِطَاقَتَيْنِ الْمُتَشَابِهَتَيْن.'),
      shadow: text('Find each picture and its shadow.', 'Trouve chaque image et son ombre.', 'نَبْحَثُ عَنْ كُلِّ صُورَةٍ وَظِلِّهَا.'),
      word: text('Find each picture and its word.', 'Trouve chaque image et son mot.', 'نَبْحَثُ عَنْ كُلِّ صُورَةٍ وَكَلِمَتِهَا.'),
    })[pairing],
  resourceIds: (config) => config.items,

  slots: [
    {
      id: 'items',
      label: text('Pictures', 'Images', 'الصور'),
      help: text('Each picture becomes a pair of cards.', 'Chaque image devient une paire de cartes.', 'تصبح كل صورة زوجًا من البطاقات.'),
      kinds: ['object', 'animal', 'character', 'shape', 'number', 'letter', 'flag', 'symbol'],
      min: 2,
      max: 60,
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'pairing',
      type: 'choice',
      label: text('What makes a pair', "Ce qui forme une paire", 'ما الذي يكوّن الزوج'),
      options: [
        { value: 'same', label: text('The same picture', 'La même image', 'الصورة نفسها') },
        { value: 'shadow', label: text('Picture and shadow', 'Image et ombre', 'صورة وظلها') },
        { value: 'word', label: text('Picture and word', 'Image et mot', 'صورة وكلمة') },
      ],
      get: (config) => config.pairing,
      set: (config, value) => ({ ...config, pairing: value as MemoryConfig['pairing'] }),
    },
    {
      id: 'pairs',
      type: 'number',
      level: true,
      label: text('Number of pairs', 'Nombre de paires', 'عدد الأزواج'),
      min: 2,
      max: 12,
      get: (config, level) => config.levels[level].pairs,
      set: (config, pairs, level) => setLevel(config, level, { pairs }),
    },
    {
      id: 'rounds',
      type: 'number',
      level: true,
      advanced: true,
      label: text('Rounds', 'Manches', 'الجولات'),
      min: 1,
      max: 10,
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
    {
      id: 'peek',
      type: 'toggle',
      advanced: true,
      label: text('Show all cards at the start', 'Montrer les cartes au début', 'إظهار كل البطاقات في البداية'),
      get: (config) => config.peek,
      set: (config, peek) => ({ ...config, peek }),
    },
  ],

  validate: (config, ctx) => {
    const issues = tooFew(config.items, ctx, 2);
    if (config.pairing === 'word') issues.push(...nameIssues(config.items, ctx));
    if (issues.some(({ level }) => level === 'error')) return issues;
    const pictures = usable(config, ctx);
    issues.push(...tooFew(pictures.map(({ id }) => id), ctx, 2));
    const { pairs } = forLevel(config.levels, ctx.difficulty);
    const have = pictures.length;
    if (have > 1 && have < pairs) {
      const level = LEVEL_NAMES[ctx.difficulty];
      issues.push({
        level: 'warning',
        slotId: 'items',
        message: text(
          `${level.en}: there are only ${have} pictures, so this level plays with ${have} pairs instead of ${pairs}.`,
          `${level.fr} : il n’y a que ${have} images, ce niveau se joue donc avec ${have} paires au lieu de ${pairs}.`,
          `${level.ar}: عدد الصور ${have} فقط، لذلك يُلعب هذا المستوى بعدد ${have} من الأزواج بدلًا من ${pairs}.`,
        ),
      });
    }
    return issues;
  },
  plan: (config, ctx) => {
    const { rng, rules, difficulty, lang } = ctx;
    const pictures = usable(config, ctx);
    if (pictures.length < 2) return [];
    const { pairs, rounds } = forLevel(config.levels, difficulty);
    const clash = config.pairing === 'word' ? (a: Resource, b: Resource) => shareAName(a, b, lang) : undefined;
    return dealPairs(rng, pictures, { pairs, rounds: rules.rounds ?? rounds, shuffle: rules.shuffle, clash }).map((chosen) => {
      const cards = chosen.flatMap((picture): MemoryCard[] => [
        { key: `${picture.id}:a`, resourceId: picture.id, face: 'picture' },
        { key: `${picture.id}:b`, resourceId: picture.id, face: SECOND_FACE[config.pairing] },
      ]);
      return { cards: rng.shuffle(cards), peek: config.peek };
    });
  },

  suggest: ({ resources, catalog, lang }) => {
    const pictures = resources.filter(isPicture);
    const named = allNamed(pictures, lang);
    const base = (items: Resource[], preset: Partial<MemoryConfig>) => memory.createConfig({ resources: items, catalog, preset }) as unknown as Record<string, unknown>;
    return {
      ideas: [
        ...(pictures.length >= 3
          ? [
              {
                id: 'memory:same',
                templateId: 'memory-pictures',
                engineId: 'memory' as const,
                title: text('Find the pairs', 'Trouve les paires', 'لِنَبْحَثْ عَنِ الْمُتَشَابِهَات'),
                reason: text(`Works with any ${pictures.length} pictures.`, `Fonctionne avec ces ${pictures.length} images.`, `تعمل مع هذه الصور (${pictures.length}).`),
                config: base(pictures, { pairing: 'same' }),
                score: 0.8,
              },
            ]
          : []),
        ...(named.length >= 3
          ? [
              {
                id: 'memory:word',
                templateId: 'memory-words',
                engineId: 'memory' as const,
                title: text('Pictures and words', 'Images et mots', 'صُوَرٌ وَكَلِمَات'),
                reason: text('Every picture has a name.', 'Chaque image a un nom.', 'لكل صورة اسم.'),
                config: base(named, { pairing: 'word' }),
                score: 0.6,
              },
            ]
          : []),
      ],
      missing: missingNames(pictures, text('Memory with words', 'Jeu de mémoire avec des mots', 'ذاكرة الكلمات')),
    };
  },
};
