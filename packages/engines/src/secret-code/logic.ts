import { forLevel, type EngineLogic, type LocalizedText } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, isPicture, targetsFor, text } from '../kit/pictures.ts';

const MODES = ['colours', 'number'] as const;
const TELLS = ['full', 'each', 'count'] as const;
const INPUTS = ['line', 'pad'] as const;
const MOST = ['10', '20', '50', '100', '500', '1000'] as const;
/** There are so many different pegs. */
export const SIGN_COUNT = 8;

const zSecretCodeConfig = z.object({
  /** A lock with hidden signs, or a number that somebody thinks of. */
  mode: z.enum(MODES).default('colours'),
  /** What is behind the door. A treasure when nobody chose anything. */
  items: zIds(60),
  levels: zLevels(
    {
      /* The lock. */
      tells: z.enum(TELLS),
      places: z.number().int().min(2).max(5),
      signs: z.number().int().min(3).max(SIGN_COUNT),
      repeats: z.boolean(),
      /* The number. */
      most: z.enum(MOST),
      input: z.enum(INPUTS),
      rounds: z.number().int().min(1).max(9),
    },
    {
      1: { tells: 'full', places: 3, signs: 4, repeats: false, most: '10', input: 'line', rounds: 3 },
      2: { tells: 'each', places: 4, signs: 5, repeats: false, most: '50', input: 'line', rounds: 3 },
      3: { tells: 'count', places: 4, signs: 6, repeats: false, most: '1000', input: 'pad', rounds: 3 },
    },
  ),
});
export type SecretCodeConfig = z.output<typeof zSecretCodeConfig>;
type Mode = SecretCodeConfig['mode'];
type LevelConfig = SecretCodeConfig['levels'][1];

/** Plain data only. */
export interface LockRound {
  kind: 'lock';
  code: number[];
  places: number;
  signs: number;
  repeats: boolean;
  tells: LevelConfig['tells'];
  /** Behind the door, or null for the treasure. */
  item: string | null;
  seed: number;
}
export interface NumberRound {
  kind: 'number';
  secret: number;
  /** The number is between 1 and this. */
  max: number;
  input: LevelConfig['input'];
}
export type SecretCodeRound = LockRound | NumberRound;

const LOCK = {
  each: text('Open the lock! Put in the signs and turn the key.', 'Ouvre la serrure ! Place les signes et tourne la clé.', 'لِنَفْتَحِ الْقُفْل! نَضَعُ الرُّمُوزَ وَنُدِيرُ الْمِفْتَاح.'),
  count: text('Open the lock! It only tells how many signs are right.', 'Ouvre la serrure ! Elle dit seulement combien de signes sont justes.', 'لِنَفْتَحِ الْقُفْل! يُخْبِرُنَا كَمْ رَمْزًا صَحِيحًا وَضَعْنَا.'),
  twice: text('Open the lock! The same sign can be there twice.', 'Ouvre la serrure ! Un même signe peut y être deux fois.', 'لِنَفْتَحِ الْقُفْل! قَدْ يَتَكَرَّرُ الرَّمْزُ نَفْسُه.'),
};
const NUMBER = text('I am thinking of a number. Can you find it?', 'Je pense à un nombre. Tu le trouves ?', 'أُفَكِّرُ فِي عَدَدٍ. هَلْ نَجِدُه؟');

const isLock = ({ mode }: SecretCodeConfig) => mode === 'colours';
const isNumber = ({ mode }: SecretCodeConfig) => mode === 'number';
/** Without signs that come twice, there have to be more signs than places. */
const signsOf = ({ places, signs, repeats }: LevelConfig, index: number, rounds: number) => {
  const own = Math.max(signs, repeats ? 3 : places + 1);
  return Math.min(SIGN_COUNT, index > 0 && index === rounds - 1 ? own + 1 : own);
};
const option = (value: string, label: LocalizedText) => ({ value, label });

export const secretCode: EngineLogic<SecretCodeConfig, SecretCodeRound> = {
  id: 'secret-code',
  version: '1.0.0',
  name: text('Crack the code', 'Perce le secret', 'لِنَكْشِفِ السِّرّ'),
  description: text(
    'Finding something out by clever trying: the signs of a lock that says how good every try was, or a number by higher and lower.',
    'Trouver un secret par essais réfléchis : les signes d’une serrure qui dit ce que vaut chaque essai, ou un nombre avec plus grand et plus petit.',
    'اكتشاف السر بمحاولات ذكية: رموز قفل يخبرنا كم اقتربنا بعد كل محاولة، أو عدد نبحث عنه بأكبر وأصغر.',
  ),
  schema: zSecretCodeConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zSecretCodeConfig.parse({ ...startingConfig('secret-code', catalog, preset), items: resources.filter(isPicture).map(({ id }) => id) }),
  instructions: (config, difficulty) => {
    if (isNumber(config)) return NUMBER;
    const { tells, repeats } = forLevel(config.levels, difficulty);
    return repeats ? LOCK.twice : tells === 'count' ? LOCK.count : LOCK.each;
  },
  resourceIds: (config) => config.items,

  slots: [
    {
      id: 'items',
      label: text('Behind the door', 'Derrière la porte', 'خلف الباب'),
      help: text('What waits inside the lock. Without pictures, children find a treasure.', 'Ce qui attend dans le coffre. Sans image, les enfants trouvent un trésor.', 'ما ينتظر داخل الخزنة. إن لم تكن هناك صور يجد الأطفال كنزًا.'),
      kinds: ['object', 'animal', 'shape', 'number', 'letter'],
      min: 0,
      max: 60,
      needs: (config) => (isLock(config) ? 0 : null),
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('What is secret', 'Ce qui est secret', 'ما هو السر'),
      options: [
        option('colours', text('The signs of a lock', 'Les signes d’une serrure', 'رموز قفل')),
        option('number', text('A number', 'Un nombre', 'عدد')),
      ],
      get: ({ mode }) => mode,
      set: (config, mode) => ({ ...config, mode: mode as Mode }),
    },
    {
      id: 'tells', type: 'choice', level: true, visible: isLock,
      label: text('What the lock tells', 'Ce que dit la serrure', 'ما يخبر به القفل'),
      options: [
        option('full', text('How each sign is, and which ones are out', 'L’état de chaque signe, et ceux qui sont exclus', 'حال كل رمز، والرموز المستبعدة')),
        option('each', text('How each sign is', 'L’état de chaque signe', 'حال كل رمز')),
        option('count', text('Only how many are right', 'Seulement combien sont justes', 'عدد الرموز الصحيحة فقط')),
      ],
      get: (config, level) => config.levels[level].tells,
      set: (config, tells, level) => setLevel(config, level, { tells: tells as LevelConfig['tells'] }),
    },
    {
      id: 'places', type: 'number', level: true, min: 2, max: 5, visible: isLock,
      label: text('Signs in the code', 'Signes dans le code', 'عدد رموز الشيفرة'),
      get: (config, level) => config.levels[level].places,
      set: (config, places, level) => setLevel(config, level, { places }),
    },
    {
      id: 'signs', type: 'number', level: true, min: 3, max: SIGN_COUNT, visible: isLock,
      label: text('Signs to choose from', 'Signes proposés', 'عدد الرموز المعروضة'),
      help: text('One more in the last round.', 'Un de plus à la dernière manche.', 'يزيد رمزًا واحدًا في الجولة الأخيرة.'),
      get: (config, level) => config.levels[level].signs,
      set: (config, signs, level) => setLevel(config, level, { signs }),
    },
    {
      id: 'repeats', type: 'toggle', level: true, visible: isLock,
      label: text('A sign can be in the code twice', 'Un signe peut être deux fois dans le code', 'قد يتكرر الرمز في الشيفرة'),
      get: (config, level) => config.levels[level].repeats,
      set: (config, repeats, level) => setLevel(config, level, { repeats }),
    },
    {
      id: 'most', type: 'choice', level: true, visible: isNumber,
      label: text('Largest number', 'Plus grand nombre', 'أكبر عدد'),
      help: text('Half of it in the first round.', 'La moitié à la première manche.', 'نصفه في الجولة الأولى.'),
      options: MOST.map((most) => option(most, text(most, most, most))),
      get: (config, level) => config.levels[level].most,
      set: (config, most, level) => setLevel(config, level, { most: most as LevelConfig['most'] }),
    },
    {
      id: 'input', type: 'choice', level: true, visible: isNumber,
      label: text('How children choose a number', 'Comment choisir un nombre', 'كيف يختار الأطفال العدد'),
      options: [
        option('line', text('On the number line', 'Sur la ligne des nombres', 'على خط الأعداد')),
        option('pad', text('They write it', 'Ils l’écrivent', 'يكتبونه')),
      ],
      get: (config, level) => config.levels[level].input,
      set: (config, input, level) => setLevel(config, level, { input: input as LevelConfig['input'] }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 9, advanced: true,
      label: text('Rounds', 'Manches', 'عدد الجولات'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: () => [],
  plan: (config, { rng, rules, difficulty, resource }) => {
    const level = forLevel(config.levels, difficulty);
    const rounds = rules.rounds ?? level.rounds;
    if (isNumber(config)) {
      let before = 0;
      return Array.from({ length: rounds }, (_, i): NumberRound => {
        const max = Number(level.most) / (i === 0 && rounds > 1 ? 2 : 1);
        const secret = rng.pick(Array.from({ length: max }, (_, n) => n + 1).filter((n) => n !== before));
        before = secret;
        return { kind: 'number', secret, max, input: level.input };
      });
    }
    const pictures = available(config.items, { resource }).map(({ id }) => id);
    const items = targetsFor(rng, pictures.length > 0 ? pictures : [null], rounds, rules.shuffle);
    return items.map((item, i): LockRound => {
      const { places, repeats, tells } = level;
      const signs = signsOf(level, i, rounds);
      const pegs = Array.from({ length: signs }, (_, sign) => sign);
      const code = repeats ? Array.from({ length: places }, () => rng.pick(pegs)) : rng.sample(pegs, places);
      return { kind: 'lock', code, places, signs, repeats, tells, item, seed: rng.int(1, 1e6) };
    });
  },

  suggest: ({ resources, catalog }) => {
    const pictures = resources.filter(isPicture);
    if (pictures.length === 0) return { ideas: [], missing: [] };
    return {
      ideas: [
        {
          id: 'secret-code:colours', templateId: 'open-the-lock', engineId: 'secret-code', score: 0.25,
          title: text('Open the lock', 'Ouvre la serrure', 'لِنَفْتَحِ الْقُفْل'),
          reason: text('Your pictures wait behind the door.', 'Vos images attendent derrière la porte.', 'صورك تنتظر خلف الباب.'),
          config: secretCode.createConfig({ resources: pictures, catalog, preset: { mode: 'colours' } }),
        },
      ],
      missing: [],
    };
  },
  retheme: (config, items) => (isLock(config) ? { ...config, items } : null),
  help: () => 'tips',
  printable: () => false,
};
