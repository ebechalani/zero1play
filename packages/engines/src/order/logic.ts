import { forLevel, type ConfigIssue, type Difficulty, type EngineLogic, type Lang, type LocalizedText, type PlanContext } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { targetsFor, text } from '../kit/pictures.ts';
import { drawNumbers } from './numbers.ts';
import { settings } from './settings.ts';
import { HISTORIES, HISTORY_IDS, picturesOf, SENTENCES_PER_LEVEL, STORIES, STORY_IDS, type HistoryId, type StoryId } from './tales.ts';

export const MODES = ['numbers', 'letters', 'sentence', 'story', 'history'] as const;
/** So many own sentences, so many letters in each, and so many words a child can put in order. */
export const OWN = { sentences: 40, letters: 90, from: 3, to: 10 };

const zOwn = z.array(z.string().max(OWN.letters)).max(OWN.sentences).default([]);
const zOrderConfig = z.object({
  mode: z.enum(MODES).default('numbers'),
  kind: z.enum(['whole', 'negative', 'decimal']).default('whole'),
  /** Small letters instead of capitals. */
  small: z.boolean().default(false),
  stories: z.array(z.enum(STORY_IDS as [StoryId, ...StoryId[]])).max(STORIES.length).default([...STORY_IDS]),
  histories: z.array(z.enum(HISTORY_IDS as [HistoryId, ...HistoryId[]])).max(HISTORIES.length).default([...HISTORY_IDS]),
  /** Sentences of the teacher, for each language. They take the place of ours. */
  own: z.preprocess((value) => value ?? {}, z.object({ en: zOwn, fr: zOwn, ar: zOwn })),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(20),
      /** Cards in the row. Sentences have as many as they have words. */
      count: z.number().int().min(3).max(8),
      max: z.number().int().min(10).max(1000),
      down: z.enum(['up', 'down', 'both']),
      letters: z.enum(['neighbours', 'gaps', 'words']),
      years: z.enum(['cards', 'places', 'hidden']),
    },
    {
      1: { rounds: 4, count: 4, max: 10, down: 'up', letters: 'neighbours', years: 'cards' },
      2: { rounds: 5, count: 6, max: 100, down: 'up', letters: 'gaps', years: 'places' },
      3: { rounds: 5, count: 7, max: 1000, down: 'both', letters: 'words', years: 'hidden' },
    },
  ),
});
export type OrderConfig = z.output<typeof zOrderConfig>;
export type Years = OrderConfig['levels'][1]['years'];

interface Base {
  /** For everything that the stage draws by lot, such as the order in which the cards lie. */
  seed: number;
  /** So many cards at the beginning of the row are there from the start. They show what to do. */
  given: number;
}
/** Plain data only. */
export type OrderRound = Base &
  (
    | { mode: 'numbers'; values: number[]; down: boolean }
    | { mode: 'letters'; values: string[] }
    | { mode: 'words'; count: number }
    | { mode: 'sentence'; level: Difficulty; index: number }
    | { mode: 'sentence'; own: string }
    | { mode: 'story'; id: StoryId; count: number }
    | { mode: 'history'; id: HistoryId; count: number; years: Years }
  );

const LATIN = [...'abcdefghijklmnopqrstuvwxyz'];
export const ALPHABETS: Record<Lang, readonly string[]> = { en: LATIN, fr: LATIN, ar: [...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'] };

export const wordsOf = (sentence: string) => sentence.trim().split(/\s+/).filter(Boolean);
/** The sentences of a teacher that can be played. */
export const ownOf = (config: OrderConfig, lang: Lang) => config.own[lang].filter((sentence) => wordsOf(sentence).length >= OWN.from && wordsOf(sentence).length <= OWN.to);

function drawLetters({ rng, lang }: PlanContext, count: number, asks: 'neighbours' | 'gaps', small: boolean, effort: number): string[] {
  const alphabet = ALPHABETS[lang];
  // The first train begins with the first letter, as every alphabet does. Later on, letters come from everywhere.
  const window = asks === 'neighbours' ? count : Math.min(alphabet.length, Math.round(count * (1.6 + effort * 3)));
  const first = effort === 0 ? 0 : rng.int(0, alphabet.length - window);
  const places = rng.sample(Array.from({ length: window }, (_, i) => first + i), count).sort((a, b) => a - b);
  return places.map((place) => (small ? alphabet[place] : alphabet[place].toUpperCase()));
}

function plan(config: OrderConfig, ctx: PlanContext): OrderRound[] {
  const { rng, difficulty, rules, lang } = ctx;
  const level = forLevel(config.levels, difficulty);
  const total = rules.rounds ?? level.rounds;
  const base = (index: number): Base => ({ seed: rng.int(1, 1e6), given: difficulty === 1 && index === 0 ? 1 : 0 });
  const rounds = <Item, Round>(items: readonly Item[], make: (item: Item, index: number) => Round) => items.map((item, index) => ({ ...make(item, index), ...base(index) }));
  const all = Array.from({ length: total }, (_, index) => index);
  const effortOf = (index: number) => (total > 1 ? index / (total - 1) : 0);
  // Above the first level, trains grow by one wagon on the way.
  const lengthOf = (index: number) => (difficulty > 1 && level.count < 7 && level.count > 4 && effortOf(index) < 0.5 ? level.count - 1 : level.count);

  switch (config.mode) {
    case 'numbers':
      return rounds(all, (index) => {
        const down = level.down === 'down' || (level.down === 'both' && index % 2 === 1);
        const values = drawNumbers(rng, { count: lengthOf(index), max: level.max, kind: config.kind, effort: effortOf(index) });
        return { mode: 'numbers' as const, down, values: down ? values.reverse() : values };
      });
    case 'letters':
      return rounds(all, (index) =>
        level.letters === 'words' ? { mode: 'words' as const, count: lengthOf(index) } : { mode: 'letters' as const, values: drawLetters(ctx, lengthOf(index), level.letters, config.small, effortOf(index)) },
      );
    case 'sentence': {
      const own = ownOf(config, lang);
      if (own.length > 0) return rounds(targetsFor(rng, own, total, rules.shuffle), (sentence) => ({ mode: 'sentence' as const, own: sentence })).map((round) => ({ ...round, given: 0 }));
      const ours = Array.from({ length: SENTENCES_PER_LEVEL }, (_, index) => index);
      return rounds(targetsFor(rng, ours, total, rules.shuffle), (index) => ({ mode: 'sentence' as const, level: difficulty, index })).map((round) => ({ ...round, given: 0 }));
    }
    case 'story': {
      // A long story needs one that has enough to tell. But a story that a teacher has chosen is always told.
      const isChoice = config.stories.length < STORIES.length;
      const long = config.stories.filter((id) => isChoice || picturesOf(id, level.count).length >= Math.min(level.count, 5));
      return rounds(inOrderOf(STORY_IDS, targetsFor(rng, long.length > 0 ? long : config.stories, total, rules.shuffle), rules.shuffle), (id) => ({ mode: 'story' as const, id, count: level.count }));
    }
    case 'history':
      return rounds(targetsFor(rng, config.histories, total, rules.shuffle), (id) => ({ mode: 'history' as const, id, count: level.count, years: level.years })).map((round) => ({ ...round, given: 0 }));
  }
}

/** The easier stories come first, unless a teacher wants to keep an order. */
const inOrderOf = <T>(order: readonly T[], drawn: T[], sorts: boolean) => (sorts && new Set(drawn).size === drawn.length ? drawn.sort((a, b) => order.indexOf(a) - order.indexOf(b)) : drawn);

const TRAIN = {
  up: text('Put the numbers on the train, from small to large.', 'Mets les nombres sur le train, du plus petit au plus grand.', 'نَضَعُ الْأَعْدَادَ عَلَى الْقِطَارِ مِنَ الْأَصْغَرِ إِلَى الْأَكْبَر.'),
  down: text('Put the numbers on the train, from large to small.', 'Mets les nombres sur le train, du plus grand au plus petit.', 'نَضَعُ الْأَعْدَادَ عَلَى الْقِطَارِ مِنَ الْأَكْبَرِ إِلَى الْأَصْغَر.'),
  both: text('Put the numbers on the train, one after the other.', 'Mets les nombres sur le train, dans l’ordre.', 'نَضَعُ الْأَعْدَادَ عَلَى الْقِطَارِ بِالتَّرْتِيب.'),
};
const ALPHABET = {
  letters: text('Line up the letters as in the alphabet: A,\u00a0B,\u00a0C!', 'Range les lettres comme dans l’alphabet : A,\u00a0B,\u00a0C !', 'نُرَتِّبُ حُرُوفَ الْهِجَاءِ: أَلِف، بَاء، تَاء!'),
  words: text('Line up the words by their first letters: A,\u00a0B,\u00a0C!', 'Range les mots d’après leur première lettre : A,\u00a0B,\u00a0C !', 'نُرَتِّبُ الْكَلِمَاتِ بِحَسَبِ الْحَرْفِ الْأَوَّلِ: أَلِف، بَاء، تَاء!'),
};
const INSTRUCTIONS: Record<Exclude<OrderConfig['mode'], 'numbers' | 'letters'>, LocalizedText> = {
  sentence: text('Make a sentence with the words.', 'Fais une phrase avec les mots.', 'نُكَوِّنُ جُمْلَةً مِنَ الْكَلِمَات.'),
  story: text('What comes first? Put the pictures in order.', 'Qu’est-ce qui vient d’abord ? Mets les images dans l’ordre.', 'مَاذَا يَأْتِي أَوَّلًا؟ نُرَتِّبُ الصُّوَر.'),
  history: text('What happened first, and what came later?', 'Qu’est-ce qui s’est passé d’abord, et ensuite ?', 'مَاذَا حَدَثَ أَوَّلًا، وَمَاذَا حَدَثَ بَعْدَ ذٰلِك؟'),
};
function instructions({ mode, levels }: OrderConfig, difficulty: Difficulty, round?: OrderRound): LocalizedText {
  const level = forLevel(levels, difficulty);
  if (mode === 'numbers') return TRAIN[round?.mode === 'numbers' ? (round.down ? 'down' : 'up') : level.down];
  if (mode === 'letters') return ALPHABET[level.letters === 'words' ? 'words' : 'letters'];
  return INSTRUCTIONS[mode];
}

const UNPLAYABLE = text(
  `Every sentence needs ${OWN.from} to ${OWN.to} words. The others are left out.`,
  `Chaque phrase doit avoir de ${OWN.from} à ${OWN.to} mots. Les autres ne sont pas utilisées.`,
  `تحتاج كل جملة إلى ${OWN.from} حتى ${OWN.to} كلمات. لا تظهر الجمل الأخرى في اللعبة.`,
);

function validate(config: OrderConfig, { lang }: PlanContext): ConfigIssue[] {
  const isOff = config.mode === 'sentence' && ownOf(config, lang).length < config.own[lang].length;
  return isOff ? [{ level: 'warning', message: UNPLAYABLE }] : [];
}

export const order: EngineLogic<OrderConfig, OrderRound> = {
  id: 'order',
  version: '1.0.0',
  name: text('In the right order', 'Dans l’ordre', 'لِنُرَتِّبْ'),
  description: text(
    'Children put numbers, letters, words or the pictures of a story in the right order.',
    'Les enfants rangent dans l’ordre des nombres, des lettres, des mots ou les images d’une histoire.',
    'يرتب الأطفال الأعداد أو الحروف أو الكلمات أو صور قصة.',
  ),
  schema: zOrderConfig,

  createConfig: ({ catalog, preset }) => zOrderConfig.parse(startingConfig('order', catalog, preset)),
  instructions,
  resourceIds: () => [],
  slots: [],
  settings,
  validate,
  plan,
  suggest: () => ({ ideas: [], missing: [] }),
};
