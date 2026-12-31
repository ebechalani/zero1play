import { type Difficulty, type EngineLogic, type LocalizedText, type Rng } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import { allOf, cellsOf, countOf, press, REACHES, shortest, type House, type Reach } from './house.ts';

const GOALS = ['sleep', 'party', 'both'] as const;
/** More colours for the walls than most games have rounds. */
export const WALLS = 5;
/** So many houses are tried until one needs just as many presses as wished. Some wishes cannot be granted. */
const TRIES = 24;

const zPresses = z.number().int().min(1).max(12);
const zLightsConfig = z.object({
  reach: z.enum(REACHES).default('cross'),
  levels: zLevels(
    {
      size: z.number().int().min(3).max(5),
      goal: z.enum(GOALS),
      /** The fewest presses for the first house, and for the last one. */
      first: zPresses,
      last: zPresses,
      rounds: z.number().int().min(1).max(12),
    },
    {
      1: { size: 3, goal: 'sleep', first: 1, last: 3, rounds: 4 },
      2: { size: 4, goal: 'sleep', first: 3, last: 5, rounds: 4 },
      3: { size: 5, goal: 'both', first: 5, last: 9, rounds: 4 },
    },
  ),
});
export type LightsConfig = z.output<typeof zLightsConfig>;

/** Plain data only. */
export interface LightsRound extends House {
  /** Which windows are lit at the beginning, one bit for each. */
  lit: number;
  /** Everybody wants to sleep, or to have a party. */
  goal: 'sleep' | 'party';
  /** The fewest presses. */
  best: number;
  /** Which colour the walls have, and who lives behind which window. */
  wall: number;
  seed: number;
}

/** All lights out, or all of them on. */
export const goalOf = ({ size, goal }: Pick<LightsRound, 'size' | 'goal'>) => (goal === 'sleep' ? 0 : allOf(size));

/** Pressing windows of a finished house makes a puzzle, and pressing them again solves it. */
function makePuzzle(rng: Rng, house: House, to: number, wished: number, used: ReadonlySet<number>): Pick<LightsRound, 'lit' | 'best'> {
  const count = house.size ** 2;
  let found = { lit: press(house, to, [0]), best: 1 };
  let worst = Infinity;
  for (let i = 0; i < TRIES && worst > 0; i++) {
    const lit = press(house, to, rng.sample(cellsOf(allOf(house.size)), Math.min(count, wished)));
    const best = countOf(shortest(house, lit, to)!);
    const fault = Math.abs(best - wished) + (used.has(lit) ? 0.5 : 0);
    if (best > 0 && fault < worst) [found, worst] = [{ lit, best }, fault];
  }
  return found;
}

const INSTRUCTIONS: Record<(typeof GOALS)[number], LocalizedText> = {
  sleep: text('Everybody is sleepy. Let’s turn off all the lights!', 'Tout le monde a sommeil. Éteins toutes les lumières !', 'اَلْكُلُّ نَعْسَان. لِنُطْفِئْ كُلَّ الْأَضْوَاء!'),
  party: text('It’s party time! Let’s light up every window!', 'C’est la fête ! Allume toutes les fenêtres !', 'حَانَ وَقْتُ الْحَفْلَة! لِنُضِئْ كُلَّ النَّوَافِذ!'),
  both: text('A moon on the roof? All lights off! Balloons? All lights on!', 'Une lune sur le toit ? Éteins tout ! Des ballons ? Allume tout !', 'هِلَالٌ عَلَى السَّطْح؟ لِنُطْفِئْ كُلَّ الْأَضْوَاء! بَالُونَات؟ لِنُضِئْهَا كُلَّهَا!'),
};

const numberSetting = (id: 'size' | 'first' | 'last' | 'rounds', min: number, max: number, label: LocalizedText, help?: LocalizedText): EngineLogic<LightsConfig>['settings'][number] => ({
  id, type: 'number', level: true, min, max, label, help,
  get: (config: LightsConfig, level: Difficulty) => config.levels[level][id],
  set: (config: LightsConfig, value: number, level: Difficulty) => setLevel(config, level, { [id]: value }),
});

export const lights: EngineLogic<LightsConfig, LightsRound> = {
  id: 'lights',
  version: '1.0.0',
  name: text('Lights out', 'Éteins les lumières', 'لِنُطْفِئِ الْأَضْوَاء'),
  description: text(
    'A puzzle with a house at night: every window that is pressed changes its neighbours, too. Which windows make the whole house dark?',
    'Un casse-tête avec une maison la nuit : chaque fenêtre que l’on touche change aussi ses voisines. Lesquelles plongent toute la maison dans le noir ?',
    'لغز في بيت ليلا: كل نافذة نضغطها تغيّر جاراتها أيضا. أي النوافذ تجعل البيت كله مظلما؟',
  ),
  schema: zLightsConfig,

  createConfig: ({ catalog, preset }) => zLightsConfig.parse(startingConfig('lights', catalog, preset)),
  instructions: ({ levels }, difficulty) => INSTRUCTIONS[levels[difficulty].goal],
  resourceIds: () => [],
  slots: [],
  settings: [
    numberSetting('size', 3, 5, text('Windows in a row', 'Fenêtres par rangée', 'عدد النوافذ في الصف')),
    {
      id: 'goal', type: 'choice', level: true,
      label: text('What the friends want', 'Ce que veulent les amis', 'ما يريده الأصدقاء'),
      options: [
        { value: 'sleep', label: text('To sleep: all lights off', 'Dormir : tout éteindre', 'النوم: كل الأضواء مطفأة') },
        { value: 'party', label: text('A party: all lights on', 'Faire la fête : tout allumer', 'حفلة: كل الأضواء مضاءة') },
        { value: 'both', label: text('Both in turn', 'Les deux, à tour de rôle', 'الاثنان بالتناوب') },
      ],
      get: (config, level) => config.levels[level].goal,
      set: (config, goal, level) => setLevel(config, level, { goal: goal as (typeof GOALS)[number] }),
    },
    numberSetting('first', 1, 12, text('Presses for the first house', 'Appuis pour la première maison', 'عدد الضغطات للبيت الأول'), text('The fewest that are needed.', 'Le nombre minimal nécessaire.', 'أقل عدد يكفي للحل.')),
    numberSetting(
      'last', 1, 12,
      text('Presses for the last house', 'Appuis pour la dernière maison', 'عدد الضغطات للبيت الأخير'),
      text('When a house does not need so many, it comes as close as possible.', 'Si une maison n’en demande pas autant, le jeu s’en approche le plus possible.', 'إن لم يحتج البيت إلى هذا العدد، تختار اللعبة أقرب عدد ممكن.'),
    ),
    {
      id: 'reach', type: 'choice', advanced: true,
      label: text('A press changes', 'Un appui change', 'الضغطة تغيّر'),
      options: [
        { value: 'cross', label: text('The window and its neighbours', 'La fenêtre et ses voisines', 'النافذة وجاراتها') },
        { value: 'row', label: text('Its whole row and column', 'Toute sa ligne et sa colonne', 'صفها وعمودها كاملين') },
      ],
      get: ({ reach }) => reach,
      set: (config, reach) => ({ ...config, reach: reach as Reach }),
    },
    numberSetting('rounds', 1, 12, text('Houses', 'Maisons', 'عدد البيوت')),
  ],
  validate: () => [],
  plan: ({ reach, levels }, { rng, difficulty, rules }) => {
    const { size, goal, first, last, rounds } = levels[difficulty];
    const count = rules.rounds ?? rounds;
    const walls = rng.shuffle(Array.from({ length: WALLS }, (_, i) => i));
    const used = new Set<number>();
    return Array.from({ length: count }, (_, index): LightsRound => {
      const house = { size, reach, goal: goal === 'both' ? (index % 2 === 0 ? 'sleep' as const : 'party' as const) : goal };
      const wished = Math.round(first + ((last - first) * index) / Math.max(1, count - 1));
      const puzzle = makePuzzle(rng, house, goalOf(house), wished, used);
      used.add(puzzle.lit);
      return { ...house, ...puzzle, wall: walls[index % WALLS]!, seed: rng.int(1, 1e6) };
    });
  },
  suggest: () => ({ ideas: [], missing: [] }),
};
