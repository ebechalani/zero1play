import { forLevel, type Catalog, type EngineLogic, type PlanContext, type Resource } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, clamp, isPicture, targetsFor, text, tooFew } from '../kit/pictures.ts';
import { KINDS, planChanges, type Change } from './changes.ts';
import { planDetail, type Detail } from './detail.ts';
import { compose, guestsOf, type Thing } from './scene.ts';

const FEWEST = 3;
/** How many places are marked in the picture. */
const MARKS = { three: 3, six: 6, all: 0 } as const;

/** One detail is found faster than five differences. */
const DETAIL_LEVELS = { 1: { rounds: 5 }, 2: { rounds: 6 }, 3: { rounds: 7 } };

const zDifferencesConfig = z.object({
  mode: z.enum(['two', 'detail']).default('two'),
  items: zIds(),
  /** Backgrounds. Without one, the scene of a theme that goes with the pictures is taken. */
  places: zIds(40),
  /** What may be different. */
  kinds: z.array(z.enum(KINDS)).min(1).max(KINDS.length).default([...KINDS]),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(20),
      things: z.number().int().min(6).max(14),
      changes: z.number().int().min(2).max(7),
      marks: z.enum(['three', 'six', 'all']),
    },
    {
      1: { rounds: 3, things: 7, changes: 3, marks: 'three' },
      2: { rounds: 4, things: 10, changes: 5, marks: 'six' },
      3: { rounds: 4, things: 13, changes: 7, marks: 'all' },
    },
  ),
});
export type DifferencesConfig = z.output<typeof zDifferencesConfig>;

interface Landscape {
  placeId: string | null;
  /** From the back to the front. */
  things: Thing[];
}
/** Plain data only. */
export type TwoRound = Landscape & { mode: 'two'; changes: Change[] };
export type DetailRound = Landscape & Detail & { mode: 'detail' };
export type DifferencesRound = TwoRound | DetailRound;

const KIND_NAMES = {
  gone: text('Something is missing', 'Quelque chose manque', 'شيء ناقص'),
  other: text('Another thing', 'Un autre objet', 'شيء آخر'),
  turn: text('Turned around', 'Retourné', 'معكوس'),
  size: text('Bigger or smaller', 'Plus grand ou plus petit', 'أكبر أو أصغر'),
  move: text('Another place', 'Une autre place', 'مكان آخر'),
  color: text('Another colour', 'Une autre couleur', 'لون آخر'),
};

/** The scene of the theme that has the most of these pictures. */
function sceneOf(ids: readonly string[], { themes }: Catalog): string[] {
  const fit = themes.map(({ backgroundId, objectIds }) => ({ backgroundId, share: objectIds.filter((id) => ids.includes(id)).length }));
  const best = fit.reduce<(typeof fit)[number] | null>((best, one) => (one.backgroundId && one.share > (best?.share ?? 0) ? one : best), null);
  return best?.backgroundId ? [best.backgroundId] : [];
}

const picturesOf = (config: DifferencesConfig, ctx: Pick<PlanContext, 'resource'>) => available(config.items, ctx).filter(isPicture);

function createConfig({ resources, catalog, preset }: { resources: Resource[]; catalog: Catalog; preset?: Record<string, unknown> }): DifferencesConfig {
  const config = zDifferencesConfig.parse(startingConfig('differences', catalog, preset));
  const items = resources.filter(isPicture).map(({ id }) => id);
  const places = resources.filter(({ kind }) => kind === 'background').map(({ id }) => id);
  if (items.length > 0) config.items = items;
  if (places.length > 0) config.places = places;
  if (config.places.length === 0) config.places = sceneOf(config.items, catalog);
  return config;
}

export const differences: EngineLogic<DifferencesConfig, DifferencesRound> = {
  id: 'differences',
  version: '1.0.0',
  name: text('Spot the difference', 'Le jeu des différences', 'لِنَجِدِ الْفُرُوق'),
  description: text(
    'Two pictures that are almost the same, or a small detail that has to be found again. The pictures are made afresh for every game.',
    'Deux images presque pareilles, ou un petit détail à retrouver. Les images sont nouvelles à chaque partie.',
    'صورتان متشابهتان إلى حد بعيد، أو تفصيل صغير يبحث الأطفال عن مكانه. تتجدد الصور في كل لعبة.',
  ),
  schema: zDifferencesConfig,

  createConfig,
  instructions: ({ mode }, _difficulty, round) =>
    round?.mode === 'detail' && round.turns > 0
      ? text('This piece is turned. Where is it in the picture?', 'Ce morceau est tourné. Où est-il dans l’image ?', 'دَارَ هٰذَا الْجُزْءُ حَوْلَ نَفْسِهِ. أَيْنَ هُوَ فِي الصُّورَة؟')
    : mode === 'detail'
      ? text('Where is this in the picture?', 'Où est ce détail dans l’image ?', 'أَيْنَ هٰذَا فِي الصُّورَة؟')
      : text('What is different? Tap it!', 'Qu’est-ce qui est différent ? Touche-le !', 'مَا الْمُخْتَلِفُ بَيْنَ الصُّورَتَيْن؟ لِنَلْمِسْه!'),
  resourceIds: ({ items, places }) => [...items, ...places],

  slots: [
    {
      id: 'items',
      label: text('Things in the picture', 'Ce qu’on voit dans l’image', 'الأشياء في الصورة'),
      help: text('Ten or more make every picture a new one. Birds and clouds find their place in the sky.', 'Avec dix images ou plus, chaque scène est nouvelle. Les oiseaux et les nuages trouvent leur place dans le ciel.', 'مع عشر صور أو أكثر يكون كل مشهد جديدًا. تجد الطيور والغيوم مكانها في السماء.'),
      kinds: ['object', 'animal', 'character', 'shape', 'number', 'letter', 'flag', 'symbol'],
      min: FEWEST,
      max: 60,
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
    {
      id: 'places',
      label: text('Scenes', 'Décors', 'المشاهد'),
      help: text('Where it takes place. With several scenes, they take turns.', 'L’endroit où se passe le jeu. S’il y a plusieurs décors, ils alternent.', 'المكان الذي تجري فيه اللعبة. إذا اخترت عدة مشاهد فإنها تتناوب.'),
      kinds: ['background'],
      min: 0,
      max: 12,
      get: (config) => config.places,
      set: (config, places) => ({ ...config, places }),
    },
  ],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('Game', 'Jeu', 'اللعبة'),
      options: [
        { value: 'two', label: text('Compare two pictures', 'Comparer deux images', 'المقارنة بين صورتين') },
        { value: 'detail', label: text('Find a detail', 'Retrouver un détail', 'البحث عن تفصيل') },
      ],
      get: ({ mode }) => mode,
      set: (config, mode) => ({ ...config, mode: mode as DifferencesConfig['mode'] }),
    },
    {
      id: 'changes', type: 'number', level: true, min: 2, max: 7,
      label: text('Differences', 'Différences', 'عدد الفروق'),
      visible: ({ mode }) => mode === 'two',
      get: (config, level) => config.levels[level].changes,
      set: (config, changes, level) => setLevel(config, level, { changes }),
    },
    {
      id: 'marks', type: 'choice', level: true,
      label: text('Where to look', 'Où chercher', 'أين يبحث الأطفال'),
      options: [
        { value: 'three', label: text('Three marked places', 'Trois endroits marqués', 'ثلاثة أماكن محددة') },
        { value: 'six', label: text('Six marked places', 'Six endroits marqués', 'ستة أماكن محددة') },
        { value: 'all', label: text('The whole picture', 'Toute l’image', 'الصورة كلها') },
      ],
      visible: ({ mode }) => mode === 'detail',
      get: (config, level) => config.levels[level].marks,
      set: (config, marks, level) => setLevel(config, level, { marks: marks as keyof typeof MARKS }),
    },
    {
      id: 'things', type: 'number', level: true, min: 6, max: 14,
      label: text('Things in the picture', 'Éléments dans l’image', 'عدد الأشياء في الصورة'),
      get: (config, level) => config.levels[level].things,
      set: (config, things, level) => setLevel(config, level, { things }),
    },
    {
      id: 'kinds', type: 'multi', advanced: true,
      label: text('What may be different', 'Ce qui peut changer', 'ما الذي يمكن أن يختلف'),
      help: text('A colour is never the only kind of difference, because not everybody sees colours well.', 'La couleur n’est jamais la seule différence, car tout le monde ne distingue pas bien les couleurs.', 'لا يكون اللون الفرق الوحيد أبدًا، لأن بعض الأطفال لا يميزون الألوان جيدًا.'),
      visible: ({ mode }) => mode === 'two',
      options: KINDS.map((value) => ({ value, label: KIND_NAMES[value] })),
      get: ({ kinds }) => kinds,
      set: (config, kinds) => ({ ...config, kinds: kinds as DifferencesConfig['kinds'] }),
    },
  ],

  validate: (config, ctx) => tooFew(picturesOf(config, ctx).map(({ id }) => id), ctx, FEWEST),

  plan(config, ctx) {
    const { rng, rules, difficulty, resource, catalog } = ctx;
    const pictures = picturesOf(config, ctx);
    if (pictures.length < FEWEST) return [];
    const level = forLevel(config.levels, difficulty);
    const count = rules.rounds ?? level.rounds;
    const places = available(config.places.length > 0 ? config.places : sceneOf(config.items, catalog), { resource });
    const scenes = places.length > 0 ? targetsFor(rng, places, count, rules.shuffle) : Array.from({ length: count }, () => undefined);
    const asked = new Set<string>();

    return scenes.map((place, index): DifferencesRound => {
      const progress = count > 1 ? index / (count - 1) : 0.5;
      const pool = guestsOf(pictures, place);
      // The first pictures of a level are emptier.
      const things = level.things - (progress < 0.5 && level.things > 7 ? 1 : 0);
      const subtle = clamp((difficulty - 1) * 0.36 + progress * 0.28, 0, 1);
      if (config.mode === 'detail') {
        // The same thing twice would be two right answers.
        const composition = compose(rng, pool, place, Math.min(things, pool.length));
        const detail = planDetail(rng, composition.things, { marks: Math.min(MARKS[level.marks], pool.length), subtle, canTurn: difficulty === 3 && progress > 0.5 }, asked);
        asked.add(composition.things[detail.target].id);
        return { mode: 'detail', placeId: place?.id ?? null, things: composition.things, ...detail };
      }
      // A second cow only comes when there would be too little to compare.
      const number = Math.min(things, Math.max(pool.length, level.changes + 3));
      let best: Pick<TwoRound, 'things' | 'changes'> = { things: [], changes: [] };
      // Now and then the things stand too close together for so many changes. Then they are set anew.
      for (let trial = 0; trial < 12 && best.changes.length < level.changes; trial++) {
        const composition = compose(rng, pool, place, number);
        const changes = planChanges(rng, { ...composition, pool, place }, { count: level.changes, kinds: config.kinds, subtle });
        if (changes.length > best.changes.length) best = { things: composition.things, changes };
      }
      return { mode: 'two', placeId: place?.id ?? null, ...best };
    });
  },

  suggest({ resources, catalog }) {
    const pictures = resources.filter(isPicture);
    if (pictures.length < FEWEST) return { ideas: [], missing: [] };
    const more = pictures.length >= 7 ? 0.1 : 0;
    return {
      ideas: [
        {
          id: 'differences:two', templateId: 'spot-the-difference', engineId: 'differences', score: 0.5 + more,
          title: text('Almost the same', 'Presque pareilles', 'صُورَتَانِ مُتَشَابِهَتَان'),
          reason: text('These pictures make a scene with small differences.', 'Ces images forment une scène avec de petites différences.', 'تكوّن هذه الصور مشهدًا فيه فروق صغيرة.'),
          config: createConfig({ resources, catalog, preset: { mode: 'two' } }),
        },
        {
          id: 'differences:detail', templateId: 'find-the-detail', engineId: 'differences', score: 0.42 + more,
          title: text('Under the magnifying glass', 'Sous la loupe', 'تَحْتَ الْعَدَسَةِ الْمُكَبِّرَة'),
          reason: text('A small piece of one picture has to be found again.', 'On retrouve un petit morceau d’une image.', 'يبحث الأطفال عن جزء صغير من إحدى الصور.'),
          config: createConfig({ resources, catalog, preset: { mode: 'detail', levels: DETAIL_LEVELS } }),
        },
      ],
      missing: [],
    };
  },
  retheme: (config, objectIds) => (objectIds.length >= FEWEST ? { ...config, items: objectIds.slice(0, 60), places: [] } : null),
  // Between two pictures there is always one more thing to be found, so there is always one more hint.
  help: ({ mode }) => (mode === 'two' ? 'tips' : 'answer'),
};
