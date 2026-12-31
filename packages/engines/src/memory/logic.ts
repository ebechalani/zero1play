import { forLevel, type EngineLogic, type Resource } from '@zero1/core';
import { LEVEL_NAMES } from '@zero1/i18n/levels.ts';
import { z } from 'zod';
import { startingConfig, zIds, zLevels } from '../kit/config.ts';
import { planMatches, type MatchRound } from '../kit/match/rounds.ts';
import { allNamed, isPicture, missingNames, nameIssues, text, tooFew } from '../kit/pictures.ts';
import { dealCards, needsPictures, pairsIn } from './decks.ts';
import { settings } from './settings.ts';
import { OPERATIONS, type Sum } from './sums.ts';
import type { Tune } from './tunes.ts';

export const MEMORY_PAIRINGS = ['same', 'shadow', 'word', 'sounds', 'case', 'quantity', 'sum'] as const;
export type Pairing = (typeof MEMORY_PAIRINGS)[number];
export const zMemoryConfig = z.object({
  /** The pictures that become pairs. For other pairs: things that make a sound, letters, or things to count. */
  items: zIds(),
  /** What makes a pair. */
  pairing: z.enum(MEMORY_PAIRINGS).default('same'),
  /** Nobody, another child at the same screen, or the friend on the screen. */
  against: z.enum(['none', 'friend', 'zero']).default('none'),
  /** Only for sums. */
  operation: z.enum([...OPERATIONS, 'mixed']).default('plus'),
  /** Show all cards for a moment before they turn over. */
  peek: z.boolean().default(true),
  levels: zLevels(
    {
      pairs: z.number().int().min(2).max(12),
      rounds: z.number().int().min(1).max(10),
      /** The biggest number on the cards. Null: what is usual for these pairs. */
      upTo: z.number().int().min(3).max(100).nullable(),
      sounds: z.enum(['things', 'instruments', 'tunes']),
      /** How much the friend on the screen remembers. */
      friend: z.enum(['little', 'half', 'most']),
    },
    {
      1: { pairs: 3, rounds: 2, upTo: null, sounds: 'things', friend: 'little' },
      2: { pairs: 6, rounds: 1, upTo: null, sounds: 'instruments', friend: 'half' },
      3: { pairs: 8, rounds: 1, upTo: null, sounds: 'tunes', friend: 'most' },
    },
  ),
});
export type MemoryConfig = z.output<typeof zMemoryConfig>;
export type FriendMemory = MemoryConfig['levels'][1]['friend'];

export interface MemoryCard {
  key: string;
  /** Two cards with the same one belong together. It is the id of a picture, or a name for a pair that has none. */
  resourceId: string;
  face: 'picture' | 'shadow' | 'word' | 'sound' | 'letter' | 'form' | 'number' | 'things' | 'sum';
  /** A letter, or its form. */
  text?: string;
  /** The number, or how many things. */
  value?: number;
  /** What there is to count. Without it: balls. */
  pictureId?: string;
  sum?: Sum;
  /** What sounds. Without it: the recording of the picture. */
  tune?: Tune;
}
export interface MemoryRound {
  cards: MemoryCard[];
  peek: boolean;
  /** Only when two play. */
  match?: MatchRound & { friend: FriendMemory };
}

const WORDS = {
  turns: text('Find the pairs. Take turns!', 'Trouvez les paires, chacun son tour !', 'نَبْحَثُ عَنِ الْأَزْوَاج، كُلٌّ فِي دَوْرِه!'),
  same: text('Find the two cards that are the same.', 'Trouve les deux cartes identiques.', 'نَبْحَثُ عَنِ الْبِطَاقَتَيْنِ الْمُتَشَابِهَتَيْن.'),
  shadow: text('Find each picture and its shadow.', 'Trouve chaque image et son ombre.', 'نَبْحَثُ عَنْ كُلِّ صُورَةٍ وَظِلِّهَا.'),
  word: text('Find each picture and its word.', 'Trouve chaque image et son mot.', 'نَبْحَثُ عَنْ كُلِّ صُورَةٍ وَكَلِمَتِهَا.'),
  sounds: text('Find the two cards that sound the same.', 'Trouve les deux cartes qui font le même son.', 'نَبْحَثُ عَنِ الصَّوْتَيْنِ الْمُتَشَابِهَيْن.'),
  case: text('Find each big letter and its small letter.', 'Trouve chaque majuscule et sa minuscule.', 'نَبْحَثُ عَنْ كُلِّ حَرْفٍ وَشَكْلِهِ فِي الْكَلِمَة.'),
  quantity: text('Find each number and as many things.', 'Trouve chaque nombre et autant de choses.', 'نَبْحَثُ عَنْ كُلِّ عَدَدٍ وَعَنْ أَشْيَاءَ بِعَدَدِه.'),
  sum: text('Find each sum and its result.', 'Trouve chaque calcul et son résultat.', 'نَبْحَثُ عَنْ كُلِّ عَمَلِيَّةٍ وَنَاتِجِهَا.'),
};

export const memory: EngineLogic<MemoryConfig, MemoryRound> = {
  id: 'memory',
  version: '1.1.0',
  name: text('Memory', 'Jeu de mémoire', 'لُعْبَةُ الذَّاكِرَة'),
  description: text('Turn over two cards and find the pairs.', 'Retourner deux cartes et trouver les paires.', 'اقلب بطاقتين وابحث عن المتشابهتين.'),
  schema: zMemoryConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zMemoryConfig.parse({ ...startingConfig('memory', catalog, preset), items: resources.filter(isPicture).map((resource) => resource.id) }),
  // With pictures everybody knows what to do, but not that two play. Other pairs need to be explained.
  instructions: ({ pairing, against }) => WORDS[pairing === 'same' && against !== 'none' ? 'turns' : pairing],
  resourceIds: (config) => config.items,

  slots: [
    {
      id: 'items',
      label: text('Pictures', 'Images', 'الصور'),
      help: text(
        'Each picture becomes a pair of cards. Pairs of sounds use pictures that make a sound, pairs of letters use letters, and numbers use things to count. Sums need no pictures.',
        'Chaque image devient une paire de cartes. Les paires de sons utilisent les images sonores, les paires de lettres des lettres, et les nombres des choses à compter. Les calculs n’ont pas besoin d’images.',
        'تصبح كل صورة زوجًا من البطاقات. أزواج الأصوات تستعمل الصور التي لها صوت، وأزواج الحروف تستعمل الحروف، والأعداد تستعمل أشياء للعد. أما العمليات الحسابية فلا تحتاج إلى صور.',
      ),
      kinds: ['object', 'animal', 'character', 'shape', 'number', 'letter', 'flag', 'symbol'],
      min: 2,
      max: 60,
      needs: ({ pairing }) => (pairing === 'sum' ? null : needsPictures(pairing) ? 2 : 0),
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings,

  validate: (config, ctx) => {
    const isPictured = needsPictures(config.pairing);
    const issues = isPictured ? tooFew(config.items, ctx, 2) : [];
    if (config.pairing === 'word') issues.push(...nameIssues(config.items, ctx));
    if (issues.some(({ level }) => level === 'error')) return issues;
    const have = pairsIn(config, ctx);
    if (have < 2) issues.push(...tooFew([], ctx, 2 - have));
    const { pairs } = forLevel(config.levels, ctx.difficulty);
    if (have > 1 && have < pairs) {
      const level = LEVEL_NAMES[ctx.difficulty];
      issues.push(
        isPictured
          ? {
              level: 'warning',
              slotId: 'items',
              message: text(
                `${level.en}: there are only ${have} pictures, so this level plays with ${have} pairs instead of ${pairs}.`,
                `${level.fr} : il n’y a que ${have} images, ce niveau se joue donc avec ${have} paires au lieu de ${pairs}.`,
                `${level.ar}: عدد الصور ${have} فقط، لذلك يُلعب هذا المستوى بعدد ${have} من الأزواج بدلًا من ${pairs}.`,
              ),
            }
          : {
              level: 'warning',
              message: text(
                `${level.en}: these numbers make only ${have} different pairs, so this level plays with ${have} instead of ${pairs}. Allow bigger numbers.`,
                `${level.fr} : ces nombres ne donnent que ${have} paires différentes, ce niveau se joue donc avec ${have} paires au lieu de ${pairs}. Autorisez des nombres plus grands.`,
                `${level.ar}: هذه الأعداد تكوّن ${have} من الأزواج المختلفة فقط بدلًا من ${pairs}. اسمح بأعداد أكبر.`,
              ),
            },
      );
    }
    return issues;
  },
  plan: (config, ctx) => {
    const { rng, rules, difficulty } = ctx;
    const { friend, ...level } = forLevel(config.levels, difficulty);
    const decks = dealCards(config, ctx, { pairs: level.pairs, rounds: rules.rounds ?? level.rounds, shuffle: rules.shuffle });
    const isAlone = config.against === 'none';
    const matches = isAlone ? [] : planMatches(rng, decks.length, difficulty);
    return decks.map((cards, i) => ({
      cards,
      peek: config.peek && isAlone && config.pairing !== 'sounds',
      ...(isAlone ? {} : { match: { ...matches[i]!, friend } }),
    }));
  },
  // Two who play against each other want a good idea now and then, but nobody wants to see all the cards.
  help: ({ against }) => (against === 'none' ? 'answer' : 'tips'),
  printable: ({ pairing }) => pairing !== 'sounds',
  // Things to count are only decoration.
  retheme: (config, objectIds) => (config.pairing === 'quantity' ? { ...config, items: objectIds } : null),

  suggest: ({ resources, catalog, lang }) => {
    const pictures = resources.filter(isPicture);
    const named = allNamed(pictures, lang);
    const loud = pictures.filter(({ sounds }) => sounds.length > 0);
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
        ...(pictures.length >= 4
          ? [
              {
                id: 'memory:two',
                templateId: 'memory-for-two',
                engineId: 'memory' as const,
                title: text('Who finds more pairs?', 'Qui trouve le plus de paires ?', 'مَنْ يَجِدُ أَزْوَاجًا أَكْثَر؟'),
                reason: text('Two children can play it at one screen.', 'Deux enfants peuvent y jouer au même écran.', 'يمكن لطفلين أن يلعباها أمام شاشة واحدة.'),
                config: base(pictures, { pairing: 'same', against: 'friend' }),
                score: 0.5,
              },
            ]
          : []),
        ...(loud.length >= 3
          ? [
              {
                id: 'memory:sounds',
                templateId: 'sound-pairs',
                engineId: 'memory' as const,
                title: text('Listen and find the pairs', 'Écoute et trouve les paires', 'نَسْمَعُ وَنَجِدُ الْأَزْوَاج'),
                reason: text(`${loud.length} of these pictures make a sound.`, `${loud.length} de ces images font un bruit.`, `لبعض هذه الصور صوت (${loud.length}).`),
                config: base(loud, { pairing: 'sounds' }),
                score: 0.55,
              },
            ]
          : []),
      ],
      missing: missingNames(pictures, text('Memory with words', 'Jeu de mémoire avec des mots', 'ذاكرة الكلمات')),
    };
  },
};
