import { forLevel, type EngineLogic, type Resource } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, clamp, isPicture, nameIssues, targetsFor, text, tooFew, uniqueByName } from '../kit/pictures.ts';

export const PATTERN_TYPES = ['AB', 'AAB', 'ABB', 'ABC', 'AABB', 'ABBC', 'ABCD'] as const;
export type PatternType = (typeof PATTERN_TYPES)[number];
const zTypes = z.array(z.enum(PATTERN_TYPES)).min(1).max(PATTERN_TYPES.length);
const lettersIn = (type: PatternType) => new Set(type).size;

export const zPatternConfig = z.object({
  items: zIds(),
  /** Continue the row at its end, or fill gaps inside it. */
  mode: z.enum(['continue', 'missing']).default('continue'),
  levels: zLevels(
    {
      types: zTypes,
      gaps: z.number().int().min(1).max(4),
      choices: z.number().int().min(2).max(5),
      rounds: z.number().int().min(1).max(15),
    },
    {
      1: { types: ['AB'], gaps: 1, choices: 2, rounds: 5 },
      2: { types: ['AB', 'AAB', 'ABB'], gaps: 2, choices: 3, rounds: 5 },
      3: { types: ['ABC', 'AABB', 'ABBC'], gaps: 2, choices: 4, rounds: 6 },
    },
  ),
});
export type PatternConfig = z.output<typeof zPatternConfig>;

export interface PatternRound {
  type: PatternType;
  /** The complete row, as resource ids. */
  cells: string[];
  /** Positions that are empty at first, in reading order. */
  gaps: number[];
  choiceIds: string[];
}

/** In a shorter row with a gap inside, its rule could hardly be seen. In a longer one the pictures would get too small. */
const SHORTEST_WITH_GAP = 6;
const LONGEST = 12;

/** Every way to leave so many of these places empty. */
const waysToLeave = (places: readonly number[], count: number): number[][] =>
  count === 0 ? [[]] : places.flatMap((place, i) => waysToLeave(places.slice(i + 1), count - 1).map((others) => [place, ...others]));

/**
 * Whether only one answer can be right, whatever somebody sees in the row. What is left of
 * A B A B A B A may well be A B A _ _ _ A, and that could also be A B A, A B A, A. So a rule
 * says which places look the same, and wherever it holds, it has to put the same into the gaps.
 */
function isClear(cells: readonly string[], gaps: readonly number[]): boolean {
  const mirrored = (place: number) => Math.min(place, cells.length - 1 - place);
  // Nobody sees a rule that is not there twice.
  const repeating = Array.from({ length: Math.floor(cells.length / 2) }, (_, i) => (place: number) => place % (i + 1));
  return [mirrored, ...repeating].every((groupOf) => {
    const seenLike = (place: number) => new Set(cells.filter((_, other) => !gaps.includes(other) && groupOf(other) === groupOf(place)));
    const holds = cells.every((_, place) => seenLike(place).size === 1);
    return !holds || gaps.every((gap) => seenLike(gap).has(cells[gap]));
  });
}

const TYPE_OPTIONS = PATTERN_TYPES.map((value) => ({ value, label: text(value, value, value.replaceAll('A', 'أ').replaceAll('B', 'ب').replaceAll('C', 'ج').replaceAll('D', 'د')) }));

export const pattern: EngineLogic<PatternConfig, PatternRound> = {
  id: 'pattern',
  version: '1.0.0',
  name: text('Patterns', 'Suites logiques', 'الْأَنْمَاط'),
  description: text('Find out how a row goes on.', 'Trouver comment continue une suite.', 'اكتشف كيف يستمر الصف.'),
  schema: zPatternConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zPatternConfig.parse({ ...startingConfig('pattern', catalog, preset), items: resources.filter(isPicture).map((resource) => resource.id) }),
  instructions: ({ mode }) =>
    mode === 'continue'
      ? text('Look at the row. What comes next?', 'Regarde la suite. Qu’est-ce qui vient après ?', 'نَنْظُرُ إِلَى الصَّفّ. مَاذَا يَأْتِي بَعْدَ ذٰلِك؟')
      : text('Look at the row. What is missing?', 'Regarde la suite. Qu’est-ce qui manque ?', 'نَنْظُرُ إِلَى الصَّفّ. مَا النَّاقِص؟'),
  resourceIds: (config) => config.items,

  slots: [
    {
      id: 'items',
      label: text('Pictures', 'Images', 'الصور'),
      help: text('Clearly different pictures work best.', 'Choisissez plutôt des images bien différentes.', 'الصور المختلفة بوضوح هي الأفضل.'),
      kinds: ['object', 'animal', 'character', 'shape', 'number', 'letter', 'flag', 'symbol'],
      min: 2,
      max: 40,
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'mode',
      type: 'choice',
      label: text('What children do', 'Ce que font les enfants', 'ما يفعله الأطفال'),
      options: [
        { value: 'continue', label: text('Continue the row', 'Continuer la suite', 'إكمال الصف') },
        { value: 'missing', label: text('Find what is missing', 'Trouver ce qui manque', 'إيجاد الناقص') },
      ],
      get: (config) => config.mode,
      set: (config, value) => ({ ...config, mode: value as PatternConfig['mode'] }),
    },
    {
      id: 'types',
      type: 'multi',
      level: true,
      label: text('Kinds of patterns', 'Types de suites', 'أنواع الأنماط'),
      options: TYPE_OPTIONS,
      get: (config, level) => config.levels[level].types,
      set: (config, value, level) => {
        const types = PATTERN_TYPES.filter((type) => value.includes(type));
        return setLevel(config, level, { types: types.length > 0 ? types : ['AB'] });
      },
    },
    {
      id: 'gaps',
      type: 'number',
      level: true,
      label: text('Empty places', 'Places vides', 'الأماكن الفارغة'),
      min: 1,
      max: 4,
      get: (config, level) => config.levels[level].gaps,
      set: (config, gaps, level) => setLevel(config, level, { gaps }),
    },
    {
      id: 'rounds',
      type: 'number',
      level: true,
      label: text('Rounds', 'Manches', 'الجولات'),
      min: 1,
      max: 15,
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
    {
      id: 'choices',
      type: 'number',
      level: true,
      advanced: true,
      label: text('Pictures to choose from', 'Images proposées', 'عدد الصور المعروضة'),
      min: 2,
      max: 5,
      get: (config, level) => config.levels[level].choices,
      set: (config, choices, level) => setLevel(config, level, { choices }),
    },
  ],

  validate: (config, ctx) => {
    const issues = tooFew(config.items, ctx, 2);
    const have = available(config.items, ctx).length;
    const need = Math.max(...forLevel(config.levels, ctx.difficulty).types.map(lettersIn));
    if (issues.length === 0 && have < need) {
      issues.push({
        level: 'warning',
        slotId: 'items',
        message: text(`Some patterns of this level need ${need} different pictures. Simpler ones will be used.`, `Certaines suites de ce niveau demandent ${need} images différentes. Le jeu en utilisera de plus simples.`, `تحتاج بعض أنماط هذا المستوى إلى ${need} صور مختلفة. ستُستخدم أنماط أبسط.`),
      });
    }
    // Nobody has to know a name here, but those who only hear them could not play.
    return [...issues, ...nameIssues(config.items, ctx).filter(({ level }) => level === 'warning')];
  },
  plan: (config, ctx) => {
    const { rng, rules, difficulty, lang } = ctx;
    const pictures = available(config.items, ctx);
    if (pictures.length < 2) return [];
    const level = forLevel(config.levels, difficulty);
    const fitting = level.types.filter((type) => lettersIn(type) <= pictures.length);
    const types = targetsFor(rng, fitting.length > 0 ? fitting : (['AB'] as PatternType[]), rules.rounds ?? level.rounds, rules.shuffle);
    // Every picture leads a row before one of them leads again.
    const leaders = targetsFor(rng, pictures, types.length, rules.shuffle);
    const timesSeen = new Map(pictures.map(({ id }) => [id, 0]));
    let chosen: string[] = [];
    return types.map((type, round): PatternRound => {
      const letters = [...new Set(type)];
      // Those that came least go with it, and rather not those of the row before. Two with the same name only meet when there are no others.
      const turn = ({ id }: Resource) => timesSeen.get(id)! + (chosen.includes(id) ? 0.5 : 0);
      const rest = pictures.filter((picture) => picture !== leaders[round]);
      const queue = [leaders[round], ...(rules.shuffle ? rng.shuffle(rest) : rest).sort((a, b) => turn(a) - turn(b))];
      const ids = [...new Set([...uniqueByName(queue, lang), ...queue])].map(({ id }) => id);
      chosen = ids.slice(0, letters.length);
      for (const id of chosen) timesSeen.set(id, timesSeen.get(id)! + 1);
      // Long enough to see the rule twice. Every row breaks off somewhere else, or it would always go on like its beginning.
      const wanted = type.length * 2 + rng.int(0, type.length - 1) + level.gaps;
      const length = clamp(wanted, config.mode === 'missing' ? SHORTEST_WITH_GAP : 0, LONGEST);
      const cells = Array.from({ length }, (_, index) => chosen[letters.indexOf(type[index % type.length])]);
      const places = Array.from({ length }, (_, index) => index);
      // The first repetition always stays, because that is where the rule can be seen. Gaps inside a row leave its last picture, too.
      const gaps =
        config.mode === 'continue'
          ? places.slice(-level.gaps)
          : rng.shuffle(waysToLeave(places.slice(type.length, -1), level.gaps)).find((way) => isClear(cells, way))!;
      return { type, cells, gaps, choiceIds: rng.shuffle(ids.slice(0, Math.max(level.choices, letters.length))) };
    });
  },

  suggest: ({ resources, catalog }) => {
    const pictures = resources.filter(isPicture);
    if (pictures.length < 2) return { ideas: [], missing: [] };
    const config = (mode: PatternConfig['mode'], items: Resource[]) => pattern.createConfig({ resources: items, catalog, preset: { mode } }) as unknown as Record<string, unknown>;
    const reason = text('Two or more different pictures make a pattern.', 'Deux images différentes suffisent pour faire une suite.', 'صورتان مختلفتان أو أكثر تصنعان نمطًا.');
    return {
      ideas: [
        { id: 'pattern:continue', templateId: 'continue-pattern', engineId: 'pattern', title: text('What comes next?', 'Qu’est-ce qui vient après ?', 'مَاذَا يَأْتِي بَعْدَ ذٰلِك؟'), reason, config: config('continue', pictures), score: 0.65 },
        { id: 'pattern:missing', templateId: 'missing-in-pattern', engineId: 'pattern', title: text('What is missing?', 'Qu’est-ce qui manque ?', 'مَا النَّاقِص؟'), reason, config: config('missing', pictures), score: 0.45 },
      ],
      missing: [],
    };
  },
  retheme: (config, objectIds) => (objectIds.length >= 2 ? { ...config, items: objectIds.slice(0, 40) } : null),
};
