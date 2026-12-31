import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import { planLight, planPaint, type LightRound, type PaintRound } from './rounds.ts';

export type { LightRound, PaintRound } from './rounds.ts';

const zMixConfig = z.object({
  medium: z.enum(['paint', 'light']).default('paint'),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(20),
      /** Paint: the most drops that a colour is made of. */
      drops: z.number().int().min(2).max(6),
      white: z.boolean(),
      black: z.boolean(),
      /** Light: how many steps of brightness every spotlight has. With one it is just on or off. */
      steps: z.number().int().min(1).max(5),
    },
    {
      1: { rounds: 3, drops: 2, white: false, black: false, steps: 1 },
      2: { rounds: 5, drops: 4, white: true, black: false, steps: 3 },
      3: { rounds: 6, drops: 5, white: true, black: true, steps: 5 },
    },
  ),
});
export type MixConfig = z.output<typeof zMixConfig>;
export type MixRound = PaintRound | LightRound;

const isPaint = ({ medium }: MixConfig) => medium === 'paint';
const isLight = ({ medium }: MixConfig) => medium === 'light';

export const mix: EngineLogic<MixConfig, MixRound> = {
  id: 'mix',
  version: '1.0.0',
  name: text('Mix the colours', 'Mélange les couleurs', 'لِنَمْزُجِ الْأَلْوَان'),
  description: text(
    'Children find out how a colour is made: with drops of paint, or with three spotlights in a little theatre.',
    'Les enfants découvrent comment naît une couleur : avec des gouttes de peinture ou avec les trois projecteurs d’un petit théâtre.',
    'يكتشف الأطفال كيف يتكون اللون: بقطرات من الطلاء أو بثلاثة أضواء على مسرح صغير.',
  ),
  schema: zMixConfig,

  createConfig: ({ catalog, preset }) => zMixConfig.parse(startingConfig('mix', catalog, preset)),
  instructions: ({ medium, levels }, difficulty) => {
    const { drops, steps } = forLevel(levels, difficulty);
    if (medium === 'light') {
      return steps === 1
        ? text('The chameleon wants the colour of its ball. Switch on the lights!', 'Le caméléon veut la couleur de son ballon. Allume les projecteurs !', 'تُرِيدُ الْحِرْبَاءُ لَوْنَ كُرَتِهَا. لِنُشْعِلِ الْأَضْوَاء!')
        : text('How bright is each light? Make the colour of the ball!', 'Quelle force pour chaque lumière ? Trouve la couleur du ballon !', 'مَا قُوَّةُ كُلِّ ضَوْء؟ لِنَصْنَعْ لَوْنَ الْكُرَة!');
    }
    return drops === 2
      ? text('The chameleon wants the colour of the pot. Mix two colours!', 'Le caméléon veut la couleur du pot. Mélange deux couleurs !', 'تُرِيدُ الْحِرْبَاءُ لَوْنَ الْوِعَاء. لِنَمْزُجْ لَوْنَيْن!')
      : text('How many drops of each? Mix the colour of the pot!', 'Combien de gouttes de chaque ? Mélange la couleur du pot !', 'كَمْ قَطْرَةً مِنْ كُلِّ لَوْن؟ لِنَصْنَعْ لَوْنَ الْوِعَاء!');
  },
  resourceIds: () => [],
  slots: [],

  settings: [
    {
      id: 'medium', type: 'choice',
      label: text('What is mixed', 'Ce que l’on mélange', 'ما الذي يمزج'),
      options: [
        { value: 'paint', label: text('Paint, in drops', 'De la peinture, goutte à goutte', 'طلاء، قطرة قطرة') },
        { value: 'light', label: text('Light from three spotlights', 'La lumière de trois projecteurs', 'ضوء من ثلاثة مصابيح') },
      ],
      get: ({ medium }) => medium,
      set: (config, value) => ({ ...config, medium: value as MixConfig['medium'] }),
    },
    {
      id: 'drops', type: 'number', level: true, min: 2, max: 6, visible: isPaint,
      label: text('Drops in one colour, at most', 'Gouttes par couleur à trouver, au plus', 'أكبر عدد من القطرات في اللون الواحد'),
      help: text('With two drops, two colours always make a third one.', 'Avec deux gouttes, deux couleurs en donnent toujours une troisième.', 'مع قطرتين يعطي اللونان دائمًا لونًا ثالثًا.'),
      get: (config, level) => config.levels[level].drops,
      set: (config, drops, level) => setLevel(config, level, { drops }),
    },
    {
      id: 'white', type: 'toggle', level: true, visible: isPaint,
      label: text('A tube of white', 'Un tube de blanc', 'أنبوب من الأبيض'),
      get: (config, level) => config.levels[level].white,
      set: (config, white, level) => setLevel(config, level, { white }),
    },
    {
      id: 'black', type: 'toggle', level: true, visible: isPaint,
      label: text('A tube of black', 'Un tube de noir', 'أنبوب من الأسود'),
      get: (config, level) => config.levels[level].black,
      set: (config, black, level) => setLevel(config, level, { black }),
    },
    {
      id: 'steps', type: 'number', level: true, min: 1, max: 5, visible: isLight,
      label: text('Steps of brightness', 'Degrés de luminosité', 'درجات السطوع'),
      help: text('With one step, a spotlight is on or off.', 'Avec un seul degré, un projecteur est allumé ou éteint.', 'مع درجة واحدة يكون الضوء مشعلًا أو مطفأ.'),
      get: (config, level) => config.levels[level].steps,
      set: (config, steps, level) => setLevel(config, level, { steps }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 20,
      label: text('Rounds', 'Manches', 'الجولات'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: () => [],
  plan: (config, { rng, rules, difficulty }) => {
    const level = forLevel(config.levels, difficulty);
    const count = rules.rounds ?? level.rounds;
    return config.medium === 'light' ? planLight(rng, level.steps, count, difficulty) : planPaint(rng, level, count, difficulty);
  },
  suggest: () => ({ ideas: [], missing: [] }),
  // A lamp cannot be printed, but circles that overlap can be painted.
  printable: isPaint,
};
