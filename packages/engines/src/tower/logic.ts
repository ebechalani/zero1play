import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import { planMoving, planSame, RINGS, type TowerRound } from './plan.ts';

export type { TowerRound };

const MODES = ['same', 'moving'] as const;
type Mode = (typeof MODES)[number];

/** Rings of the first and of the last round. In between they become more, one by one. */
const LEVELS = {
  same: { 1: { rounds: 4, rings: 3, most: 3 }, 2: { rounds: 4, rings: 4, most: 5 }, 3: { rounds: 4, rings: 6, most: 7 } },
  moving: { 1: { rounds: 3, rings: 2, most: 3 }, 2: { rounds: 2, rings: 3, most: 4 }, 3: { rounds: 2, rings: 4, most: 5 } },
};
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const modeOf = (config: unknown): Mode => (isRecord(config) && config.mode === 'moving' ? 'moving' : 'same');

const zRings = z.number().int().min(2).max(RINGS);
const zLevelsOf = (mode: Mode) => zLevels({ rounds: z.number().int().min(1).max(12), rings: zRings, most: zRings }, LEVELS[mode]);
/** A tower that moves needs so many moves that it has fewer rings, unless somebody asks for more. */
const zTowerConfig = z.preprocess(
  (config) => (isRecord(config) ? { ...config, levels: zLevelsOf(modeOf(config)).safeParse(config.levels).data ?? config.levels } : config),
  z.object({ mode: z.enum(MODES).default('same'), levels: zLevelsOf('same') }),
);
export type TowerConfig = z.output<typeof zTowerConfig>;

/** More moves than this are a riddle for a whole afternoon. */
const LONG = 5;

export const tower: EngineLogic<TowerConfig, TowerRound> = {
  id: 'tower',
  version: '1.0.0',
  name: text('Towers of rings', 'Les tours d’anneaux', 'أَبْرَاجُ الْحَلَقَات'),
  description: text(
    'Children move rings from pole to pole, always only the top one: to build the same tower as the one they see, or to move a whole tower without ever laying a big ring on a small one.',
    'Les enfants déplacent des anneaux d’une tige à l’autre, toujours celui du dessus : pour construire la même tour que le modèle, ou pour déménager une tour entière sans jamais poser un grand anneau sur un petit.',
    'ينقل الأطفال حلقات من عمود إلى آخر، والعليا وحدها دائمًا: ليبنوا برجًا مثل البرج الظاهر أمامهم، أو لينقلوا برجًا كاملًا من دون وضع حلقة كبيرة فوق حلقة صغيرة.',
  ),
  schema: zTowerConfig,

  createConfig: ({ catalog, preset }) => zTowerConfig.parse(startingConfig('tower', catalog, preset)),
  instructions: ({ mode }) =>
    mode === 'same'
      ? text('Build the same tower!', 'Construis la même tour !', 'لِنَبْنِ الْبُرْجَ نَفْسَهُ!')
      : text('To the flag! Never a big ring on a small one.', 'Au drapeau ! Jamais un grand anneau sur un petit.', 'إِلَى الْعَلَم! لَا نَضَعُ كَبِيرَةً فَوْقَ صَغِيرَة.'),
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'rings', type: 'number', level: true, min: 2, max: RINGS,
      label: text('Rings in the first round', 'Anneaux au premier tour', 'عدد الحلقات في الجولة الأولى'),
      get: (config, level) => config.levels[level].rings,
      set: (config, rings, level) => setLevel(config, level, { rings }),
    },
    {
      id: 'most', type: 'number', level: true, min: 2, max: RINGS,
      label: text('Rings in the last round', 'Anneaux au dernier tour', 'عدد الحلقات في الجولة الأخيرة'),
      get: (config, level) => config.levels[level].most,
      set: (config, most, level) => setLevel(config, level, { most }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 12,
      label: text('Towers', 'Nombre de tours à construire', 'عدد الأبراج'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: ({ mode, levels }, { difficulty }) => {
    const { rings, most } = forLevel(levels, difficulty);
    const count = Math.max(rings, most);
    if (mode === 'same' || count <= LONG) return [];
    const moves = 2 ** count - 1;
    return [
      {
        level: 'warning',
        message: text(
          `A tower of ${count} rings needs at least ${moves} moves. Most children have more fun with up to ${LONG} rings.`,
          `Une tour de ${count} anneaux demande au moins ${moves} coups. Jusqu’à ${LONG} anneaux, la plupart des enfants s’amusent davantage.`,
          `يحتاج برج من ${count} حلقات إلى ${moves} حركة على الأقل. يستمتع معظم الأطفال أكثر بخمس حلقات أو أقل.`,
        ),
      },
    ];
  },

  plan: ({ mode, levels }, { difficulty, rules, rng }) => {
    const level = forLevel(levels, difficulty);
    const rounds = rules.rounds ?? level.rounds;
    return Array.from({ length: rounds }, (_, i) => {
      const ease = rounds > 1 ? i / (rounds - 1) : 0;
      const count = Math.round(level.rings + (level.most - level.rings) * ease);
      return mode === 'moving' ? planMoving(rng, count, i === 0) : planSame(rng, count, ease);
    });
  },

  suggest: () => ({ ideas: [], missing: [] }),
  // Rings can be cut out and stacked. A model to look at while building cannot.
  printable: ({ mode }) => mode === 'moving',
};
