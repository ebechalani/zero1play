import type { Difficulty, EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { planMatches, type MatchRound } from '../kit/match/rounds.ts';
import { text } from '../kit/pictures.ts';

const FRIENDS = ['careless', 'attentive', 'strong'] as const;
/** What a finger on a pit shows: nothing, where the last seed falls, or also whether that is a harvest. */
const LOOKS = ['nothing', 'landing', 'harvest'] as const;

const zMancalaConfig = z.object({
  /** The seeds are counted aloud while they are sown. */
  aloud: z.boolean().default(false),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(9),
      /** Pits on each side. Null: the first level begins with three and goes on with four, and the others have six. */
      cols: z.number().int().min(3).max(6).nullable(),
      seeds: z.number().int().min(2).max(4),
      chain: z.boolean(),
      friend: z.enum(FRIENDS),
      numbers: z.boolean(),
      look: z.enum(LOOKS),
    },
    {
      1: { rounds: 2, cols: null, seeds: 3, chain: false, friend: 'careless', numbers: true, look: 'harvest' },
      2: { rounds: 2, cols: null, seeds: 3, chain: true, friend: 'attentive', numbers: true, look: 'landing' },
      3: { rounds: 2, cols: null, seeds: 4, chain: true, friend: 'strong', numbers: false, look: 'nothing' },
    },
  ),
});
export type MancalaConfig = z.output<typeof zMancalaConfig>;
type Level = MancalaConfig['levels'][Difficulty];

/** Plain data only. */
export interface MancalaRound extends MatchRound, Pick<Level, 'seeds' | 'chain' | 'friend' | 'numbers' | 'look'> {
  cols: number;
  aloud: boolean;
}

const FIRST_COLS = 3;
const usualCols = (level: Difficulty) => (level === 1 ? 4 : 6);

export const mancala: EngineLogic<MancalaConfig, MancalaRound> = {
  id: 'mancala',
  version: '1.0.0',
  name: text('Mancala', 'L’awalé', 'الْمَنْقَلَة'),
  description: text(
    'The old seed game of Africa: take the seeds of one pit, sow them one by one, and harvest on the other side. Against the friend on the screen, or against each other.',
    'Le vieux jeu de graines d’Afrique : prenez les graines d’un trou, semez-les une à une et récoltez en face. Contre l’ami à l’écran, ou l’un contre l’autre.',
    'لعبة البذور الأفريقية القديمة: خذ بذور حفرة، وازرعها واحدة واحدة، واحصد في الجهة المقابلة. ضد الصديق على الشاشة أو بين طفلين.',
  ),
  schema: zMancalaConfig,

  createConfig: ({ catalog, preset }) => zMancalaConfig.parse(startingConfig('mancala', catalog, preset)),
  instructions: ({ levels }, difficulty) =>
    levels[difficulty ?? 1].chain
      ? text(
          'Sow your seeds! Make 2 or 3 in the last pits over there, and they are yours.',
          'Sème tes graines ! Fais 2 ou 3 dans les derniers trous d’en face, et elles sont à toi.',
          'لِنَزْرَعِ الْبُذُورَ! إِذَا صَارَ فِي آخِرِ الْحُفَرِ الْمُقَابِلَةِ 2 أَوْ 3 فَهِيَ لَنَا.',
        )
      : text(
          'Sow your seeds! Make 2 or 3 in the last pit over there, and they are yours.',
          'Sème tes graines ! Fais 2 ou 3 dans le dernier trou, en face, et elles sont à toi.',
          'لِنَزْرَعِ الْبُذُورَ! إِذَا صَارَ فِي آخِرِ حُفْرَةٍ مُقَابِلَةٍ 2 أَوْ 3 فَهِيَ لَنَا.',
        ),
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'friend', type: 'choice', level: true,
      label: text('How the friend plays', 'Niveau de l’ami', 'مستوى الصديق'),
      options: [
        { value: 'careless', label: text('Carelessly', 'Distrait', 'شارد الذهن') },
        { value: 'attentive', label: text('Misses something now and then', 'Se trompe parfois', 'يخطئ أحيانًا') },
        { value: 'strong', label: text('Plans ahead', 'Prévoit ses coups', 'يخطط لحركاته') },
      ],
      get: (config, level) => config.levels[level].friend,
      set: (config, friend, level) => setLevel(config, level, { friend: friend as Level['friend'] }),
    },
    {
      id: 'cols', type: 'number', level: true, min: 3, max: 6,
      label: text('Pits on each side', 'Trous de chaque côté', 'عدد الحفر في كل جهة'),
      get: (config, level) => config.levels[level].cols ?? usualCols(level),
      set: (config, cols, level) => setLevel(config, level, { cols }),
    },
    {
      id: 'seeds', type: 'number', level: true, min: 2, max: 4,
      label: text('Seeds in each pit', 'Graines dans chaque trou', 'عدد البذور في كل حفرة'),
      get: (config, level) => config.levels[level].seeds,
      set: (config, seeds, level) => setLevel(config, level, { seeds }),
    },
    {
      id: 'chain', type: 'toggle', level: true,
      label: text('Harvest several pits in a row', 'Récolter plusieurs trous à la suite', 'حصاد عدة حفر متتالية'),
      help: text(
        'After the last pit, the ones before it are harvested as well when they also hold two or three seeds.',
        'Après le dernier trou, ceux qui le précèdent sont récoltés aussi s’ils contiennent deux ou trois graines.',
        'بعد الحفرة الأخيرة تُحصد الحفر التي قبلها أيضًا إذا كان فيها بذرتان أو ثلاث.',
      ),
      get: (config, level) => config.levels[level].chain,
      set: (config, chain, level) => setLevel(config, level, { chain }),
    },
    {
      id: 'numbers', type: 'toggle', level: true,
      label: text('Show the number of seeds', 'Afficher le nombre de graines', 'إظهار عدد البذور'),
      get: (config, level) => config.levels[level].numbers,
      set: (config, numbers, level) => setLevel(config, level, { numbers }),
    },
    {
      id: 'look', type: 'choice', level: true,
      label: text('A finger held on a pit shows', 'Un doigt posé sur un trou montre', 'ماذا يظهر عند إبقاء الإصبع على حفرة'),
      options: [
        { value: 'nothing', label: text('Nothing', 'Rien', 'لا شيء') },
        { value: 'landing', label: text('Where the last seed falls', 'Où tombe la dernière graine', 'أين تسقط البذرة الأخيرة') },
        { value: 'harvest', label: text('Also what is harvested', 'Aussi ce qui est récolté', 'وما سيُحصد أيضًا') },
      ],
      get: (config, level) => config.levels[level].look,
      set: (config, look, level) => setLevel(config, level, { look: look as Level['look'] }),
    },
    {
      id: 'aloud', type: 'toggle',
      label: text('Count the seeds aloud', 'Compter les graines à voix haute', 'عدّ البذور بصوت مسموع'),
      get: ({ aloud }) => aloud,
      set: (config, aloud) => ({ ...config, aloud }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 9,
      label: text('Matches', 'Parties', 'عدد المباريات'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],
  validate: () => [],
  plan: ({ aloud, levels }, { rng, difficulty, rules }) => {
    const { rounds, cols, seeds, chain, friend, numbers, look } = levels[difficulty];
    return planMatches(rng, rules.rounds ?? rounds, difficulty).map((round, index) => ({
      ...round,
      cols: cols ?? (difficulty === 1 && index === 0 ? FIRST_COLS : usualCols(difficulty)),
      seeds, chain, friend, numbers, look, aloud,
    }));
  },
  suggest: () => ({ ideas: [], missing: [] }),
  help: () => 'tips',
  printable: () => false,
};
