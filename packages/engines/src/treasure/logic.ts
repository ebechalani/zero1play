import { forLevel, type Difficulty, type EngineLogic, type LocalizedText, type SettingSpec } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, isPicture, targetsFor, text } from '../kit/pictures.ts';
import { CARDS, MOST_SYMBOLS, planBeach, planMap, SIGNS, TELLS, type TreasureRound } from './plan.ts';

export type { BeachRound, MapRound, TreasureRound } from './plan.ts';

const whole = (min: number, max: number) => z.number().int().min(min).max(max);
const zTreasureConfig = z.object({
  /** Warm and cold stones, signs of a map, or steps on cards. */
  mode: z.enum(['warm', 'map', 'steps']).default('warm'),
  /** What is hidden. Golden coins when nobody chose anything. */
  items: zIds(60),
  levels: zLevels(
    {
      /* The beach. */
      tells: z.enum(TELLS),
      cols: whole(4, 9),
      rows: whole(3, 7),
      /* The map. */
      signs: z.enum(SIGNS),
      cards: z.enum(CARDS),
      mapCols: whole(3, 8),
      mapRows: whole(3, 6),
      legs: whole(1, 4),
      finds: whole(1, 3),
      rounds: whole(1, 12),
    },
    {
      1: { tells: 'glimmer', cols: 5, rows: 4, signs: 'symbols', cards: 'arrows', mapCols: 5, mapRows: 4, legs: 2, finds: 2, rounds: 4 },
      2: { tells: 'colours', cols: 7, rows: 6, signs: 'letters', cards: 'arrows', mapCols: 6, mapRows: 5, legs: 3, finds: 3, rounds: 4 },
      3: { tells: 'mixed', cols: 9, rows: 7, signs: 'compass', cards: 'words', mapCols: 7, mapRows: 5, legs: 3, finds: 3, rounds: 4 },
    },
  ),
});
export type TreasureConfig = z.output<typeof zTreasureConfig>;
type Mode = TreasureConfig['mode'];

const INSTRUCTIONS: Record<Mode, LocalizedText> = {
  warm: text('A treasure lies under the stones. Let’s find it!', 'Un trésor se cache sous les pierres. Trouve-le !', 'تَحْتَ الْحِجَارَةِ كَنْزٌ. لِنَبْحَثْ عَنْهُ!'),
  map: text('Read the map and find the treasures.', 'Lis la carte et trouve les trésors.', 'نَقْرَأُ الْخَرِيطَةَ وَنَجِدُ الْكُنُوز.'),
  steps: text('Follow the cards to the treasure.', 'Suis les cartes jusqu’au trésor.', 'نَتْبَعُ الْبِطَاقَاتِ إِلَى الْكَنْز.'),
};
const TWO_TREASURES = text('Two treasures lie under the stones. Let’s find them!', 'Deux trésors se cachent sous les pierres. Trouve-les !', 'تَحْتَ الْحِجَارَةِ كَنْزَانِ. لِنَبْحَثْ عَنْهُمَا!');
const TITLES: Record<Mode, LocalizedText> = {
  warm: text('Warm or cold?', 'Tu chauffes ou tu refroidis ?', 'سَاخِنٌ أَمْ بَارِد؟'),
  map: text('Read the map', 'Lis la carte', 'لِنَقْرَأِ الْخَرِيطَة'),
  steps: text('Follow the steps', 'Suis les pas', 'لِنَتْبَعِ الْخُطُوَات'),
};
const TEMPLATES: Record<Mode, string> = { warm: 'warm-or-cold', map: 'read-the-map', steps: 'follow-the-steps' };

type LevelKey = 'cols' | 'rows' | 'mapCols' | 'mapRows' | 'legs' | 'finds' | 'rounds';
const number = (id: LevelKey, label: LocalizedText, min: number, max: number, modes: Mode[], advanced = false): SettingSpec<TreasureConfig> => ({
  id, type: 'number', level: true, label, min, max, advanced,
  visible: (config) => modes.includes(config.mode),
  get: (config, level) => config.levels[level][id],
  set: (config, value, level) => setLevel(config, level, { [id]: value }),
});
const choice = <Key extends 'tells' | 'signs' | 'cards'>(id: Key, mode: Mode, label: LocalizedText, options: Record<TreasureConfig['levels'][Difficulty][Key], LocalizedText>): SettingSpec<TreasureConfig> => ({
  id, type: 'choice', level: true, label,
  options: Object.entries<LocalizedText>(options).map(([value, label]) => ({ value, label })),
  visible: (config) => config.mode === mode,
  get: (config, level) => config.levels[level][id],
  set: (config, value, level) => setLevel(config, level, { [id]: value as never }),
});

export const treasure: EngineLogic<TreasureConfig, TreasureRound> = {
  id: 'treasure',
  version: '1.0.0',
  name: text('Treasure hunt', 'Chasse au trésor', 'الْبَحْثُ عَنِ الْكَنْز'),
  description: text(
    'Find what is hidden by thinking: with warm and cold stones, on a map, or step by step.',
    'Trouver ce qui est caché en réfléchissant : avec des pierres chaudes ou froides, sur une carte ou pas à pas.',
    'إيجاد الشيء المخبأ بالتفكير: بحجارة دافئة وباردة، أو على خريطة، أو خطوة بعد خطوة.',
  ),
  schema: zTreasureConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zTreasureConfig.parse({ ...startingConfig('treasure', catalog, preset), items: resources.filter(isPicture).map(({ id }) => id) }),
  instructions: ({ mode }, _difficulty, round) => (round?.kind === 'beach' && round.treasures.length > 1 ? TWO_TREASURES : INSTRUCTIONS[mode]),
  resourceIds: (config) => config.items,

  slots: [
    {
      id: 'items',
      label: text('Treasures', 'Trésors', 'الكنوز'),
      help: text('What is hidden. Without pictures, children find golden coins.', 'Ce qui est caché. Sans image, les enfants trouvent des pièces d’or.', 'ما هو مخبأ. إن لم تكن هناك صور يجد الأطفال قطعًا ذهبية.'),
      kinds: ['object', 'animal', 'shape', 'number', 'letter'],
      min: 0,
      max: 60,
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('How to search', 'Façon de chercher', 'طريقة البحث'),
      options: [
        { value: 'warm', label: text('Warm and cold stones', 'Pierres chaudes ou froides', 'حجارة دافئة وباردة') },
        { value: 'map', label: text('A map', 'Une carte', 'خريطة') },
        { value: 'steps', label: text('Cards with steps', 'Des cartes avec des pas', 'بطاقات عليها خطوات') },
      ],
      get: (config) => config.mode,
      set: (config, mode) => ({ ...config, mode: mode as Mode }),
    },
    choice('tells', 'warm', text('What the stones tell', 'Ce que disent les pierres', 'ما تخبر به الحجارة'), {
      glimmer: text('Colour and footprints, warmer neighbours glimmer', 'Couleur et empreintes, les voisines plus chaudes scintillent', 'لون وآثار أقدام، والحجارة الأدفأ تلمع'),
      colours: text('Colour and number', 'Couleur et nombre', 'لون وعدد'),
      numbers: text('Only a number', 'Un nombre seulement', 'عدد فقط'),
      two: text('Colour and number, two treasures', 'Couleur et nombre, deux trésors', 'لون وعدد، وكنزان'),
      mixed: text('Only numbers and two treasures, in turn', 'Nombres seuls et deux trésors, à tour de rôle', 'أعداد فقط ثم كنزان، بالتناوب'),
    }),
    number('cols', text('Stones in a row', 'Pierres par rangée', 'عدد الحجارة في الصف'), 4, 9, ['warm']),
    number('rows', text('Rows of stones', 'Rangées de pierres', 'عدد صفوف الحجارة'), 3, 7, ['warm']),
    choice('signs', 'map', text('How the map tells a place', 'Comment la carte indique un endroit', 'كيف تدل الخريطة على المكان'), {
      symbols: text('Two symbols', 'Deux symboles', 'رمزان'),
      letters: text('Letter and number', 'Lettre et nombre', 'حرف وعدد'),
      compass: text('Compass directions', 'Points cardinaux', 'جهات البوصلة'),
    }),
    choice('cards', 'steps', text('What the cards show', 'Ce que montrent les cartes', 'ما تعرضه البطاقات'), {
      arrows: text('Arrows', 'Des flèches', 'أسهم'),
      words: text('Words', 'Des mots', 'كلمات'),
    }),
    number('legs', text('Longest way, in parts', 'Trajet le plus long, en étapes', 'أطول طريق بعدد المراحل'), 1, 4, ['map', 'steps']),
    number('finds', text('Treasures on a map', 'Trésors par carte', 'عدد الكنوز في الخريطة'), 1, 3, ['map', 'steps']),
    number('mapCols', text('Columns of the map', 'Colonnes de la carte', 'أعمدة الخريطة'), 3, 8, ['map', 'steps'], true),
    number('mapRows', text('Rows of the map', 'Lignes de la carte', 'صفوف الخريطة'), 3, 6, ['map', 'steps'], true),
    number('rounds', text('Rounds', 'Manches', 'عدد الجولات'), 1, 12, ['warm', 'map', 'steps'], true),
  ],

  validate: ({ mode, levels }, { difficulty }) => {
    const { signs, mapCols, mapRows } = forLevel(levels, difficulty);
    const isCut = mode === 'map' && signs === 'symbols' && (mapCols > MOST_SYMBOLS.cols || mapRows > MOST_SYMBOLS.rows);
    return isCut
      ? [{ level: 'warning', message: text(
          'A map with two symbols has 5 columns and 4 rows at most. For a bigger map, choose letters and numbers or the compass.',
          'Une carte avec deux symboles a au plus 5 colonnes et 4 lignes. Pour une carte plus grande, choisissez les lettres et les nombres ou la boussole.',
          'الخريطة ذات الرمزين لها 5 أعمدة و4 صفوف على الأكثر. لخريطة أكبر اختر الحروف والأعداد أو البوصلة.',
        ) }]
      : [];
  },
  plan: (config, { rng, rules, difficulty, resource }) => {
    const level = forLevel(config.levels, difficulty);
    const rounds = rules.rounds ?? level.rounds;
    const perRound = config.mode === 'warm' ? 2 : level.finds;
    const pictures = available(config.items, { resource }).map(({ id }) => id);
    const items = targetsFor(rng, pictures.length > 0 ? pictures : [null], rounds * perRound, rules.shuffle);
    return Array.from({ length: rounds }, (_, i): TreasureRound => {
      const own = items.slice(i * perRound, (i + 1) * perRound);
      const progress = rounds > 1 ? i / (rounds - 1) : 0.5;
      if (config.mode === 'warm') {
        const tells = level.tells === 'mixed' ? (i % 2 === 0 ? 'numbers' : 'two') : level.tells;
        return planBeach(rng, { cols: level.cols, rows: level.rows }, tells, own, progress);
      }
      // The first maps are a little smaller.
      const less = progress < 0.5 ? 1 : 0;
      const [cols, rows] = [Math.max(3, level.mapCols - less), Math.max(3, level.mapRows - less)];
      return planMap(rng, { cols, rows, guide: config.mode === 'map' ? level.signs : level.cards, finds: level.finds, legs: level.legs }, own);
    });
  },

  suggest: ({ resources, catalog }) => {
    const pictures = resources.filter(isPicture);
    if (pictures.length === 0) return { ideas: [], missing: [] };
    const idea = (mode: Mode, reason: LocalizedText, score: number, preset = {}) => ({
      id: `treasure:${mode}`, templateId: TEMPLATES[mode], engineId: 'treasure' as const, title: TITLES[mode], reason, score,
      config: treasure.createConfig({ resources: pictures, catalog, preset: { mode, ...preset } }),
    });
    return {
      ideas: [
        idea('warm', text('Your pictures lie under the stones.', 'Vos images se cachent sous les pierres.', 'صورك مخبأة تحت الحجارة.'), 0.45),
        idea('map', text('Your pictures are the treasures on the map.', 'Vos images sont les trésors de la carte.', 'صورك هي كنوز الخريطة.'), 0.35),
        idea('steps', text('The cards lead to your pictures.', 'Les cartes mènent à vos images.', 'تقود البطاقات إلى صورك.'), 0.3, { levels: { 3: { legs: 4 } } }),
      ],
      missing: [],
    };
  },
  retheme: (config, items) => ({ ...config, items }),
  printable: ({ mode }) => mode !== 'warm',
};
