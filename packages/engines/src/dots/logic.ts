import { forLevel, stripTashkeel, type ConfigIssue, type EngineLogic, type Lang, type LocalizedText, type PlanContext, type Rng } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { targetsFor, text } from '../kit/pictures.ts';
import { LIST, PICTURE_IDS, type PictureId } from './list.ts';

export const DOTS_MODES = ['next', 'numbers', 'letters', 'steps'] as const;
/** Counting on by so many, or backwards by one. */
export const STEPS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'back'] as const;
export const CASES = ['capitals', 'small', 'mixed'] as const;
type Step = (typeof STEPS)[number];
type Case = (typeof CASES)[number];

/** Unknown pictures come from a newer app. They are left out. */
const zPictures = z
  .array(z.string().max(40))
  .max(100)
  .default([])
  .transform((ids) => [...new Set(ids)].filter((id): id is PictureId => Object.hasOwn(LIST, id)));

const zDotsConfig = z
  .object({
    mode: z.enum(DOTS_MODES).default('numbers'),
    /** Only these pictures. An empty list means all of them. */
    pictures: zPictures,
    /** The game begins with this picture on every level, however few dots it has: first a small one, then those of the level. */
    first: z.enum(PICTURE_IDS).nullable().default(null),
    levels: zLevels(
      {
        min: z.number().int().min(5).max(30),
        max: z.number().int().min(5).max(30),
        rounds: z.number().int().min(1).max(20),
        steps: z.array(z.enum(STEPS)).max(STEPS.length).transform((steps) => [...new Set(steps)]),
        /** After the first picture, counting no longer begins at one, nor the alphabet with its first letter. */
        later: z.boolean(),
        letters: z.enum(CASES),
      },
      {
        1: { min: 5, max: 9, rounds: 4, steps: ['10', '2'], later: false, letters: 'capitals' },
        2: { min: 10, max: 18, rounds: 4, steps: ['2', '5', 'back', '10'], later: false, letters: 'capitals' },
        3: { min: 18, max: 30, rounds: 3, steps: ['4', '6', '3'], later: true, letters: 'mixed' },
      },
    ),
  })
  .transform((config) => {
    const levels = { ...config.levels };
    for (const n of [1, 2, 3] as const) if (levels[n].max < levels[n].min) levels[n] = { ...levels[n], max: levels[n].min };
    return { ...config, levels };
  });
export type DotsConfig = z.output<typeof zDotsConfig>;
type Level = DotsConfig['levels'][1];

/** Plain data only. */
export interface DotsRound {
  mode: DotsConfig['mode'];
  picture: PictureId;
  /** What stands on the dots, in their order. Without numbers and letters there are only dots. */
  labels: (number | string)[];
  /** From one number to the next, when that is not simply one more. */
  step: number | null;
}

export const ALPHABETS: Record<Lang, string> = { en: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', fr: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', ar: 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي' };
/** Dots of a picture with more than this many are too close together for numbers with three digits. */
const ROOM_FOR_HUNDREDS = 20;

const range = (count: number) => Array.from({ length: count }, (_, i) => i);
const sizeOf = (step: Step) => (step === 'back' ? 1 : Number(step));
const fits = (step: Step, dots: number) => dots <= ROOM_FOR_HUNDREDS || sizeOf(step) * dots < 100;
const stepsOf = ({ steps }: Level): readonly Step[] => (steps.length > 0 ? steps : ['2']);

/** The pictures of a game, those with the right number of dots first and then the ones that come closest. */
function choose(config: DotsConfig, level: Level, rounds: number, { rng, rules, lang }: PlanContext): PictureId[] {
  const asked = config.pictures.length > 0 ? config.pictures : PICTURE_IDS;
  const possible = asked.filter((id) => {
    const { dots } = LIST[id];
    if (config.mode === 'letters') return dots <= ALPHABETS[lang].length;
    return config.mode !== 'steps' || stepsOf(level).some((step) => fits(step, dots));
  });
  const pool = possible.length > 0 ? possible : asked;
  const away = (id: PictureId) => Math.max(0, level.min - LIST[id].dots, LIST[id].dots - level.max);
  const mixed = rules.shuffle ? rng.shuffle(pool) : pool;
  const near = mixed.toSorted((a, b) => away(a) - away(b)).slice(0, Math.max(rounds, mixed.filter((id) => away(id) === 0).length));
  const chosen = targetsFor(rng, near, rounds, rules.shuffle);
  if (!rules.shuffle) return chosen;
  // The game gets a little longer with every picture.
  chosen.sort((a, b) => LIST[a].dots - LIST[b].dots);
  const { first } = config;
  if (!first || !pool.includes(first)) return chosen;
  return [first, ...(chosen.includes(first) ? chosen.toSpliced(chosen.indexOf(first), 1) : chosen.slice(1))];
}

function lettersFor(rng: Rng, dots: number, lang: Lang, letters: Case, later: boolean): string[] {
  const alphabet = [...ALPHABETS[lang]];
  const from = later ? rng.int(0, alphabet.length - dots) : 0;
  return alphabet.slice(from, from + dots).map((letter) => {
    // Side by side, a capital I and a small L are the same stroke.
    const isSmall = letters === 'small' || (letters === 'mixed' && rng.next() < 0.5 && letter !== 'L') || (letters === 'mixed' && letter === 'I');
    return isSmall ? letter.toLowerCase() : letter;
  });
}

/** Up to 99, as long as there are not too many dots for that. */
function numbersFor(rng: Rng, dots: number, size: number, later: boolean): number[] {
  const first = later ? rng.int(1, Math.max(1, Math.floor(99 / size) - dots + 1)) : 1;
  return range(dots).map((i) => (first + i) * size);
}

function backwardsFor(rng: Rng, dots: number, later: boolean): number[] {
  const last = later ? rng.int(1, 20) : 1;
  return range(dots).map((i) => last + dots - 1 - i);
}

const plain = ({ en, fr, ar }: LocalizedText): LocalizedText => ({ en, fr, ar: stripTashkeel(ar!) });
const MODE_NAMES: Record<DotsConfig['mode'], LocalizedText> = {
  next: text('The next dot glows, no numbers', 'Le point suivant brille, sans nombres', 'النقطة التالية تضيء بلا أعداد'),
  numbers: text('Numbers: 1, 2, 3 …', 'Nombres : 1, 2, 3…', 'أعداد: 1، 2، 3…'),
  letters: text('Letters of the alphabet', 'Lettres de l’alphabet', 'حروف الهجاء'),
  steps: text('Counting in steps', 'Compter de 2 en 2, de 5 en 5…', 'العدّ بخطوات'),
};
const STEP_NAMES: Record<Step, LocalizedText> = {
  2: text('By 2', 'De 2 en 2', 'اثنين اثنين'),
  3: text('By 3', 'De 3 en 3', 'ثلاثة ثلاثة'),
  4: text('By 4', 'De 4 en 4', 'أربعة أربعة'),
  5: text('By 5', 'De 5 en 5', 'خمسة خمسة'),
  6: text('By 6', 'De 6 en 6', 'ستة ستة'),
  7: text('By 7', 'De 7 en 7', 'سبعة سبعة'),
  8: text('By 8', 'De 8 en 8', 'ثمانية ثمانية'),
  9: text('By 9', 'De 9 en 9', 'تسعة تسعة'),
  10: text('By 10', 'De 10 en 10', 'عشرة عشرة'),
  back: text('Backwards', 'À rebours', 'عدّ تنازلي'),
};
const CASE_NAMES: Record<Case, LocalizedText> = {
  capitals: text('Capital letters', 'Majuscules', 'كبيرة'),
  small: text('Small letters', 'Minuscules', 'صغيرة'),
  mixed: text('Both', 'Les deux', 'النوعان معًا'),
};

/** A child has to hear in which steps it counts: the sign on the board is only for those who can read it. */
const COUNT_BY: Record<Step, LocalizedText> = {
  2: text('Count in twos and join the dots!', 'Compte de deux en deux et relie les points !', 'نَعُدُّ اثْنَيْنِ اثْنَيْنِ وَنَصِلُ النِّقَاط!'),
  3: text('Count in threes and join the dots!', 'Compte de trois en trois et relie les points !', 'نَعُدُّ ثَلَاثَةً ثَلَاثَةً وَنَصِلُ النِّقَاط!'),
  4: text('Count in fours and join the dots!', 'Compte de quatre en quatre et relie les points !', 'نَعُدُّ أَرْبَعَةً أَرْبَعَةً وَنَصِلُ النِّقَاط!'),
  5: text('Count in fives and join the dots!', 'Compte de cinq en cinq et relie les points !', 'نَعُدُّ خَمْسَةً خَمْسَةً وَنَصِلُ النِّقَاط!'),
  6: text('Count in sixes and join the dots!', 'Compte de six en six et relie les points !', 'نَعُدُّ سِتَّةً سِتَّةً وَنَصِلُ النِّقَاط!'),
  7: text('Count in sevens and join the dots!', 'Compte de sept en sept et relie les points !', 'نَعُدُّ سَبْعَةً سَبْعَةً وَنَصِلُ النِّقَاط!'),
  8: text('Count in eights and join the dots!', 'Compte de huit en huit et relie les points !', 'نَعُدُّ ثَمَانِيَةً ثَمَانِيَةً وَنَصِلُ النِّقَاط!'),
  9: text('Count in nines and join the dots!', 'Compte de neuf en neuf et relie les points !', 'نَعُدُّ تِسْعَةً تِسْعَةً وَنَصِلُ النِّقَاط!'),
  10: text('Count in tens and join the dots!', 'Compte de dix en dix et relie les points !', 'نَعُدُّ عَشَرَةً عَشَرَةً وَنَصِلُ النِّقَاط!'),
  back: text('Count backwards and join the dots!', 'Compte à rebours et relie les points !', 'نَعُدُّ إِلَى الْوَرَاءِ وَنَصِلُ النِّقَاط!'),
};

/** Where the game does something else than what was chosen, because what was chosen makes no game. */
function problems({ mode, levels, pictures }: DotsConfig): ConfigIssue[] {
  const warn = (en: string, fr: string, ar: string): ConfigIssue => ({ level: 'warning', message: text(en, fr, ar) });
  const asked = pictures.length > 0 ? pictures : PICTURE_IDS;
  return ([1, 2, 3] as const).flatMap((level) => {
    const { min, max, rounds, steps } = levels[level];
    const found = asked.filter((id) => LIST[id].dots >= min && LIST[id].dots <= max).length;
    const issues: ConfigIssue[] = [];
    if (mode === 'steps' && steps.length === 0) issues.push(warn(`Level ${level}: no way of counting is chosen, so the game counts by 2.`, `Niveau ${level} : aucune façon de compter n’est choisie, le jeu compte donc de 2 en 2.`, `المستوى ${level}: لم يتم اختيار طريقة للعدّ، لذلك تعدّ اللعبة اثنين اثنين.`));
    if (found === 0) issues.push(warn(`Level ${level}: no picture has ${min} to ${max} dots, so the game takes the ones that come closest.`, `Niveau ${level} : aucune image n’a de ${min} à ${max} points, le jeu prend donc les plus proches.`, `المستوى ${level}: لا توجد صورة عدد نقاطها بين ${min} و${max}، لذلك تستخدم اللعبة الأقرب إلى ذلك.`));
    else if (found < rounds) issues.push(warn(`Level ${level}: fewer pictures have ${min} to ${max} dots than the game has rounds. The others have more or fewer dots, or come twice.`, `Niveau ${level} : il y a moins d’images de ${min} à ${max} points que d’images par partie. Les autres ont plus ou moins de points, ou reviennent.`, `المستوى ${level}: الصور التي عدد نقاطها بين ${min} و${max} أقل من عدد صور اللعبة. لذلك تختلف نقاط الصور الأخرى أو تتكرر الصور.`));
    return issues;
  });
}

export const dots: EngineLogic<DotsConfig, DotsRound> = {
  id: 'dots',
  version: '1.0.0',
  name: text('Join the dots', 'Relie les points', 'لِنَصِلْ بَيْنَ النِّقَاط'),
  description: text(
    'Children join dots in the right order until a picture appears.',
    'Les enfants relient des points dans le bon ordre, et une image apparaît.',
    'يصل الأطفال بين النقاط بالترتيب الصحيح حتى تظهر صورة.',
  ),
  schema: zDotsConfig,

  createConfig: ({ catalog, preset }) => zDotsConfig.parse(startingConfig('dots', catalog, preset)),
  instructions: ({ mode }, _difficulty, round) =>
    round?.step ? COUNT_BY[round.step < 0 ? 'back' : (`${round.step}` as Step)] : ({
      next: text('Touch the glowing dots!', 'Touche les points qui brillent !', 'نَلْمِسُ النِّقَاطَ الْمُضِيئَة!'),
      numbers: text('Join the numbers in order!', 'Relie les nombres dans l’ordre !', 'نَصِلُ الْأَعْدَادَ بِالتَّرْتِيب!'),
      letters: text('Join the letters in order!', 'Relie les lettres dans l’ordre !', 'نَصِلُ الْحُرُوفَ بِالتَّرْتِيب!'),
      steps: text('Count in steps and join the dots!', 'Compte par bonds et relie les points !', 'نَعُدُّ بِالْقَفْزِ وَنَصِلُ النِّقَاط!'),
    })[mode],
  resourceIds: () => [],

  slots: [],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('On the dots', 'Sur les points', 'على النقاط'),
      options: DOTS_MODES.map((value) => ({ value, label: MODE_NAMES[value] })),
      get: (config) => config.mode,
      set: (config, value) => ({ ...config, mode: value as DotsConfig['mode'] }),
    },
    {
      id: 'steps', type: 'multi', level: true,
      label: text('Count', 'Compter', 'طريقة العدّ'),
      visible: ({ mode }) => mode === 'steps',
      options: STEPS.map((value) => ({ value, label: STEP_NAMES[value] })),
      get: (config, level) => config.levels[level].steps,
      set: (config, steps, level) => setLevel(config, level, { steps: steps as Step[] }),
    },
    {
      id: 'min', type: 'number', level: true, min: 5, max: 30,
      label: text('Fewest dots', 'Nombre minimal de points', 'أقل عدد من النقاط'),
      get: (config, level) => config.levels[level].min,
      set: (config, min, level) => setLevel(config, level, { min, max: Math.max(min, config.levels[level].max) }),
    },
    {
      id: 'max', type: 'number', level: true, min: 5, max: 30,
      label: text('Most dots', 'Nombre maximal de points', 'أكبر عدد من النقاط'),
      get: (config, level) => config.levels[level].max,
      set: (config, max, level) => setLevel(config, level, { max, min: Math.min(max, config.levels[level].min) }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 20,
      label: text('Pictures per game', 'Images par partie', 'عدد الصور في اللعبة'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
    {
      id: 'later', type: 'toggle', level: true, advanced: true,
      label: text('Start in the middle', 'Commencer au milieu', 'البدء من الوسط'),
      help: text(
        'After the first picture, the first dot is no longer 1 or A, but for example 23 or G. It always glows.',
        'Après la première image, le premier point n’est plus 1 ou A, mais par exemple 23 ou G. Il brille toujours.',
        'بعد الصورة الأولى لا تبدأ النقاط من 1 أو من الحرف الأول، بل من 23 مثلًا. والنقطة الأولى تضيء دائمًا.',
      ),
      visible: ({ mode }) => mode !== 'next',
      get: (config, level) => config.levels[level].later,
      set: (config, later, level) => setLevel(config, level, { later }),
    },
    {
      id: 'letters', type: 'choice', level: true, advanced: true,
      label: text('Kind of letters', 'Type de lettres', 'نوع الحروف اللاتينية'),
      visible: ({ mode }) => mode === 'letters',
      options: CASES.map((value) => ({ value, label: CASE_NAMES[value] })),
      get: (config, level) => config.levels[level].letters,
      set: (config, letters, level) => setLevel(config, level, { letters: letters as Case }),
    },
    {
      id: 'pictures', type: 'multi', advanced: true,
      label: text('Only these pictures', 'Seulement ces images', 'هذه الصور فقط'),
      help: text('Without a choice, all pictures take part.', 'Sans choix, toutes les images participent.', 'من دون اختيار تشارك كل الصور.'),
      options: PICTURE_IDS.map((value) => ({ value, label: plain(LIST[value].name) })),
      get: (config) => config.pictures,
      set: (config, pictures) => ({ ...config, pictures: pictures as PictureId[] }),
    },
  ],

  validate: problems,
  plan: (config, ctx) => {
    const { rng, rules, difficulty, lang } = ctx;
    const { mode } = config;
    const level = forLevel(config.levels, difficulty);
    const pictures = choose(config, level, rules.rounds ?? level.rounds, ctx);
    return pictures.map((picture, round): DotsRound => {
      const { dots } = LIST[picture];
      const later = level.later && round > 0;
      if (mode === 'next') return { mode, picture, labels: [], step: null };
      if (mode === 'letters') return { mode, picture, labels: lettersFor(rng, dots, lang, level.letters, later), step: null };
      if (mode === 'numbers') return { mode, picture, labels: numbersFor(rng, dots, 1, later), step: null };
      const all = stepsOf(level);
      const possible = all.filter((step) => fits(step, dots));
      const steps = possible.length > 0 ? possible : all;
      const step = steps[round % steps.length];
      if (step === 'back') return { mode, picture, labels: backwardsFor(rng, dots, later), step: -1 };
      return { mode, picture, labels: numbersFor(rng, dots, sizeOf(step), later), step: sizeOf(step) };
    });
  },

  suggest: () => ({ ideas: [], missing: [] }),
};
