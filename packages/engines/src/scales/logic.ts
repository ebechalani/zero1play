import { forLevel, type EngineLogic, type Resource } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, isPicture, text, tooFew } from '../kit/pictures.ts';
import { MOST_THINGS, planScales, type Mode, type ScalesRound } from './rounds.ts';
import type { Size, System } from './units.ts';

export type { Load, ScalesRound } from './rounds.ts';

const LEVELS = [1, 2, 3] as const;

const zScalesConfig = z.object({
  mode: z.enum(['things', 'numbers', 'weigh']).default('things'),
  /** Things to put on the pans, from heavy to light. */
  items: zIds(60),
  units: z.enum(['metric', 'imperial']).default('metric'),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(20),
      /** Things: how many sorts there are in one task. */
      sorts: z.number().int().min(1).max(3),
      /** Things: the most that have to be put on a pan. */
      most: z.number().int().min(3).max(MOST_THINGS),
      /** Numbers: the largest sum. */
      max: z.number().int().min(10).max(100),
      /** Numbers: how many weights lie ready. */
      pieces: z.number().int().min(4).max(7),
      /** Numbers: weights can be put on both pans. */
      both: z.boolean(),
      /** Shows how much lies on each pan. */
      hasSums: z.boolean(),
      /** Parcels: whole kilograms, grams, or both. */
      size: z.enum(['whole', 'small', 'mixed']),
      /** Parcels: children choose the right label at the end. */
      label: z.boolean(),
    },
    {
      1: { rounds: 5, sorts: 1, most: 6, max: 10, pieces: 4, both: false, hasSums: true, size: 'whole', label: true },
      2: { rounds: 5, sorts: 2, most: 8, max: 20, pieces: 5, both: false, hasSums: false, size: 'small', label: true },
      3: { rounds: 6, sorts: 3, most: 9, max: 100, pieces: 5, both: true, hasSums: false, size: 'mixed', label: true },
    },
  ),
});
export type ScalesConfig = z.output<typeof zScalesConfig>;

const isIn = (mode: Mode) => (config: ScalesConfig) => config.mode === mode;
const hasNumbers = ({ mode }: ScalesConfig) => mode !== 'things';
/** As many sorts of things as the richest level needs. */
const fewest = ({ levels }: ScalesConfig) => Math.max(...LEVELS.map((n) => levels[n].sorts));
const isThing = (resource: Resource) => isPicture(resource) && ['object', 'animal', 'symbol'].includes(resource.kind);

export const scales: EngineLogic<ScalesConfig, ScalesRound> = {
  id: 'scales',
  version: '1.0.0',
  name: text('The scales', 'La balance', 'الْمِيزَان'),
  description: text(
    'Put things or weights on the pans until the scales are in balance: count, calculate, or weigh parcels.',
    'Poser des objets ou des poids sur les plateaux jusqu’à l’équilibre : compter, calculer ou peser des colis.',
    'وضع أشياء أو أوزان على الكفتين حتى يتوازن الميزان: للعد أو الحساب أو وزن الطرود.',
  ),
  schema: zScalesConfig,

  createConfig: ({ resources, catalog, preset }) => zScalesConfig.parse({ ...startingConfig('scales', catalog, preset), items: resources.filter(isThing).slice(0, 60).map(({ id }) => id) }),
  instructions: ({ mode, levels }, difficulty) => {
    const { both, sorts } = forLevel(levels, difficulty);
    if (mode === 'weigh') return text('How heavy is the parcel? Put weights on the empty pan.', 'Combien pèse le colis ? Pose des poids sur le plateau vide.', 'كَمْ يَزِنُ الطَّرْد؟ نَضَعُ الْأَوْزَانَ فِي الْكِفَّةِ الْفَارِغَة.');
    if (mode === 'numbers') {
      return both
        ? text('Make it balance. You can put weights on both sides!', 'Trouve l’équilibre. Tu peux poser des poids des deux côtés !', 'لِنُوَازِنِ الْكِفَّتَيْن. يُمْكِنُنَا وَضْعُ الْأَوْزَانِ فِي الْجِهَتَيْن!')
        : text('Make both sides the same.', 'Mets la même chose des deux côtés.', 'لِنَجْعَلِ الْجِهَتَيْنِ مُتَسَاوِيَتَيْن.');
    }
    return sorts > 1
      ? text('Look what weighs the same. Then make it balance.', 'Regarde ce qui pèse pareil. Puis trouve l’équilibre.', 'لِنَنْظُرْ مَا يَتَسَاوَى فِي الْوَزْن، ثُمَّ نُوَازِنُ الْكِفَّتَيْن.')
      : text('Fill the empty pan until the scales are in balance.', 'Remplis le plateau vide jusqu’à l’équilibre.', 'لِنَمْلَأِ الْكِفَّةَ الْفَارِغَةَ حَتَّى يَتَوَازَنَ الْمِيزَان.');
  },
  resourceIds: ({ mode, items }) => (mode === 'things' ? items : []),

  slots: [
    {
      id: 'items',
      label: text('Things for the pans', 'Objets pour les plateaux', 'أشياء للكفتين'),
      help: text(
        'Begin with the heaviest thing and end with the lightest: an earlier picture always weighs more than a later one.',
        'Commencez par l’objet le plus lourd et finissez par le plus léger : une image pèse toujours plus que les suivantes.',
        'ابدأ بالأثقل وانتهِ بالأخف: كل صورة أثقل دائمًا من الصور التي تليها.',
      ),
      kinds: ['object', 'animal', 'symbol'],
      min: 3,
      max: 60,
      needs: (config) => (config.mode === 'things' ? fewest(config) : null),
      get: ({ items }) => items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('What lies on the scales', 'Ce que l’on pose sur la balance', 'ما يوضع على الميزان'),
      options: [
        { value: 'things', label: text('Things', 'Des objets', 'أشياء') },
        { value: 'numbers', label: text('Weights with numbers', 'Des poids avec des nombres', 'أوزان عليها أعداد') },
        { value: 'weigh', label: text('A parcel that has to be weighed', 'Un colis à peser', 'طرد يجب وزنه') },
      ],
      get: ({ mode }) => mode,
      set: (config, value) => ({ ...config, mode: value as Mode }),
    },
    {
      id: 'units', type: 'choice', visible: isIn('weigh'),
      label: text('Units', 'Unités', 'وحدات الوزن'),
      options: [
        { value: 'metric', label: text('Grams and kilograms', 'Grammes et kilogrammes', 'غرامات وكيلوغرامات') },
        { value: 'imperial', label: text('Ounces and pounds', 'Onces et livres', 'أونصات وباوندات') },
      ],
      get: ({ units }) => units,
      set: (config, value) => ({ ...config, units: value as System }),
    },
    {
      id: 'size', type: 'choice', level: true, visible: isIn('weigh'),
      label: text('Weight of the parcels', 'Poids des colis', 'وزن الطرود'),
      options: [
        { value: 'whole', label: text('Whole kilograms or pounds', 'Kilogrammes ou livres entiers', 'كيلوغرامات أو باوندات كاملة') },
        { value: 'small', label: text('Grams or ounces', 'Grammes ou onces', 'غرامات أو أونصات') },
        { value: 'mixed', label: text('Both: 1 kg 250 g = 1250 g', 'Les deux : 1 kg 250 g = 1250 g', 'كلاهما: 1 كغ 250 غ = 1250 غ') },
      ],
      get: (config, level) => config.levels[level].size,
      set: (config, value, level) => setLevel(config, level, { size: value as Size }),
    },
    {
      id: 'label', type: 'toggle', level: true, visible: isIn('weigh'),
      label: text('Choose the label of the parcel at the end', 'Choisir l’étiquette du colis à la fin', 'اختيار ملصق الطرد في النهاية'),
      help: text('Children add up the weights and find the right label among three.', 'Les enfants additionnent les poids et trouvent la bonne étiquette parmi trois.', 'يجمع الأطفال الأوزان ويجدون الملصق الصحيح من بين ثلاثة.'),
      get: (config, level) => config.levels[level].label,
      set: (config, label, level) => setLevel(config, level, { label }),
    },
    {
      id: 'sorts', type: 'choice', level: true, visible: isIn('things'),
      label: text('Things in one task', 'Objets dans une même tâche', 'الأشياء في المهمة الواحدة'),
      options: [
        { value: '1', label: text('The same on both sides', 'Les mêmes des deux côtés', 'الأشياء نفسها في الجهتين') },
        { value: '2', label: text('Two sorts, one is heavier', 'Deux sortes, l’une plus lourde', 'نوعان، أحدهما أثقل') },
        { value: '3', label: text('Three sorts, in two steps', 'Trois sortes, en deux étapes', 'ثلاثة أنواع، بخطوتين') },
      ],
      get: (config, level) => String(config.levels[level].sorts),
      set: (config, value, level) => setLevel(config, level, { sorts: Number(value) }),
    },
    {
      id: 'most', type: 'number', level: true, min: 3, max: MOST_THINGS, visible: isIn('things'),
      label: text('Things to put on a pan, at most', 'Objets à poser, au plus', 'أكبر عدد من الأشياء التي توضع'),
      get: (config, level) => config.levels[level].most,
      set: (config, most, level) => setLevel(config, level, { most }),
    },
    {
      id: 'max', type: 'number', level: true, min: 10, max: 100, step: 10, visible: isIn('numbers'),
      label: text('Largest sum', 'Somme la plus grande', 'أكبر مجموع'),
      get: (config, level) => config.levels[level].max,
      set: (config, max, level) => setLevel(config, level, { max }),
    },
    {
      id: 'both', type: 'toggle', level: true, visible: isIn('numbers'),
      label: text('Weights on both pans', 'Des poids sur les deux plateaux', 'أوزان على الكفتين'),
      help: text('Then children subtract as well: 47 and 3 weigh as much as 50.', 'Les enfants doivent alors aussi soustraire : 47 et 3 pèsent autant que 50.', 'عندئذ يطرح الأطفال أيضًا: 47 و3 تساوي 50.'),
      get: (config, level) => config.levels[level].both,
      set: (config, both, level) => setLevel(config, level, { both }),
    },
    {
      id: 'sums', type: 'toggle', level: true, visible: hasNumbers,
      label: text('Show how much lies on each pan', 'Afficher le total de chaque plateau', 'إظهار مجموع كل كفة'),
      get: (config, level) => config.levels[level].hasSums,
      set: (config, hasSums, level) => setLevel(config, level, { hasSums }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 20,
      label: text('Rounds', 'Manches', 'الجولات'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
    {
      id: 'pieces', type: 'number', level: true, advanced: true, min: 4, max: 7, visible: isIn('numbers'),
      label: text('Weights to choose from', 'Poids proposés', 'عدد الأوزان المعروضة'),
      get: (config, level) => config.levels[level].pieces,
      set: (config, pieces, level) => setLevel(config, level, { pieces }),
    },
  ],

  validate: (config, ctx) => (config.mode === 'things' ? tooFew(config.items, ctx, fewest(config)) : []),
  plan: (config, ctx) => planScales(config, forLevel(config.levels, ctx.difficulty), config.mode === 'things' ? available(config.items, ctx) : [], ctx),

  suggest: ({ resources, catalog }) => {
    const things = resources.filter(isThing);
    if (things.length === 0) return { ideas: [], missing: [] };
    // Nobody has said which of them is heavier, so the same things lie on both sides.
    const preset = { mode: 'things', levels: { 2: { sorts: 1, most: 8 }, 3: { sorts: 1, most: 10 } } };
    return {
      ideas: [
        {
          id: 'scales:things', templateId: 'keep-the-balance', engineId: 'scales',
          title: text('In balance', 'En équilibre', 'فِي تَوَازُن'),
          reason: text('Things like these can be put on the scales.', 'De tels objets se posent sur une balance.', 'يمكن وضع هذه الأشياء على الميزان.'),
          config: scales.createConfig({ resources: things, catalog, preset }) as unknown as Record<string, unknown>,
          score: 0.3,
        },
      ],
      missing: [],
    };
  },
};
