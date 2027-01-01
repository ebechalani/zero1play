import { forLevel, PICTURE_KINDS, stripTashkeel, type EngineLogic, type LocalizedText, type PlanContext } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, clamp, isPicture, targetsFor, text } from '../kit/pictures.ts';
import { ALBUM, PICTURE_IDS, type PictureId } from './album.ts';
import { COLOR_IDS, colorsFor, type ColorId } from './palette.ts';

export const MODES = ['free', 'color-in', 'mirror', 'wheels'] as const;
export type PaintMode = (typeof MODES)[number];
/** In the order in which they lie on the table. */
export const TOOL_IDS = ['paint', 'crayon', 'spray', 'rainbow', 'fill', 'shapes', 'stamps', 'eraser'] as const;
export type ToolId = (typeof TOOL_IDS)[number];
/** Those that leave colour behind, wherever they go. */
const DRAWING: readonly ToolId[] = ['paint', 'crayon', 'spray', 'rainbow'];

export const PAPERS = ['white', 'night', 'scene'] as const;
export type PaperKind = (typeof PAPERS)[number];

/** How many parts the mirror makes of one. */
export const PARTS = [2, 4, 8] as const;
export type Parts = (typeof PARTS)[number];

const zPaintConfig = z.object({
  mode: z.enum(MODES).default('free'),
  /** Pictures that can be stamped. */
  stampIds: zIds(40),
  /** Scenes that can lie under the painting. */
  sceneIds: zIds(8),
  paper: z.enum(PAPERS).default('white'),
  /** Empty: those that suit the level. */
  pictures: z.array(z.enum(PICTURE_IDS)).max(PICTURE_IDS.length).default([]).transform((ids) => [...new Set(ids)]),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(20),
      colors: z.number().int().min(4).max(COLOR_IDS.length),
      tools: z.array(z.enum(TOOL_IDS)).max(TOOL_IDS.length),
      parts: z.union([z.literal(2), z.literal(4), z.literal(8)]),
      wheels: z.number().int().min(2).max(8),
    },
    {
      1: { rounds: 1, colors: 6, tools: ['paint', 'stamps', 'eraser'], parts: 2, wheels: 3 },
      2: { rounds: 1, colors: 10, tools: ['paint', 'crayon', 'stamps', 'eraser'], parts: 4, wheels: 5 },
      3: { rounds: 1, colors: 12, tools: [...TOOL_IDS], parts: 8, wheels: 8 },
    },
  ),
});
export type PaintConfig = z.output<typeof zPaintConfig>;

export interface CanvasRound {
  mode: 'free' | 'mirror';
  seed: number;
  colors: ColorId[];
  tools: ToolId[];
  /** Can be empty: then there are a few stamps that belong to the game. */
  stampIds: string[];
  sceneIds: string[];
  paper: PaperKind;
  /** 1: no mirror. */
  parts: 1 | Parts;
  /** Which half pictures are printed. */
  halves: number[];
}
export interface ColorInRound {
  mode: 'color-in';
  colors: ColorId[];
  /** Lies on the table first. The others can be fetched. */
  picture: PictureId;
  pictures: PictureId[];
}
export interface WheelsRound {
  mode: 'wheels';
  colors: ColorId[];
  paper: PaperKind;
  wheels: number;
}
export type PaintRound = CanvasRound | ColorInRound | WheelsRound;

/** Without anything to draw with, even the eraser would be useless. */
function toolsOf(wanted: readonly ToolId[]): ToolId[] {
  const tools = TOOL_IDS.filter((id) => wanted.includes(id));
  return tools.some((id) => DRAWING.includes(id)) ? tools : ['paint', ...tools];
}

function planCanvas(config: PaintConfig, ctx: PlanContext, rounds: number): CanvasRound[] {
  const { rng, rules, difficulty } = ctx;
  const { colors, tools, parts } = forLevel(config.levels, difficulty);
  const isMirror = config.mode === 'mirror';
  const stamps = available(config.stampIds, ctx).map(({ id }) => id);
  const sceneIds = isMirror ? [] : available(config.sceneIds, ctx).map(({ id }) => id);
  return Array.from({ length: rounds }, (_, i) => ({
    mode: isMirror ? 'mirror' : 'free',
    seed: rng.int(1, 1_000_000),
    colors: colorsFor(colors),
    tools: toolsOf(tools),
    // The stamps take the place of the colours, so there are at most as many.
    stampIds: (rules.shuffle && stamps.length > colors ? rng.sample(stamps, colors) : stamps).slice(0, colors),
    sceneIds,
    paper: config.paper === 'scene' && sceneIds.length === 0 ? 'white' : config.paper,
    parts: isMirror ? parts : 1,
    halves: [2 * i, 2 * i + 1],
  }));
}

function planColorIn(config: PaintConfig, { rng, rules, difficulty }: PlanContext, rounds: number): ColorInRound[] {
  const pictures = config.pictures.length > 0 ? config.pictures : PICTURE_IDS.filter((id) => ALBUM[id].level === difficulty);
  const { colors } = forLevel(config.levels, difficulty);
  return targetsFor(rng, pictures, rounds, rules.shuffle).map((picture) => ({ mode: 'color-in', colors: colorsFor(colors), picture, pictures }));
}

const INSTRUCTIONS: Record<PaintMode, LocalizedText> = {
  free: text('Let’s paint whatever we like!', 'Peins tout ce que tu veux !', 'لِنَرْسُمْ مَا نُحِبّ!'),
  'color-in': text('Choose a colour and touch the picture.', 'Choisis une couleur et touche le dessin.', 'نَخْتَارُ لَوْنًا وَنَلْمِسُ الصُّورَة.'),
  mirror: text('Paint, and watch the mirror!', 'Peins et regarde le miroir !', 'نَرْسُمُ وَنَنْظُرُ إِلَى الْمِرْآة!'),
  wheels: text('Turn the wheel and watch the line.', 'Fais tourner la roue et regarde la ligne.', 'نُدِيرُ الْعَجَلَةَ وَنُتَابِعُ الْخَطّ.'),
};

const isCanvas = ({ mode }: PaintConfig) => mode === 'free' || mode === 'mirror';
const adult = ({ en, fr, ar }: LocalizedText) => text(en!, fr!, stripTashkeel(ar!));

export const paint: EngineLogic<PaintConfig, PaintRound> = {
  id: 'paint',
  version: '1.0.0',
  name: text('Painting', 'Peinture', 'الرَّسْمُ وَالتَّلْوِين'),
  description: text(
    'Paint freely, colour pictures in, paint in a mirror or draw with toothed wheels.',
    'Peindre librement, colorier des dessins, peindre en miroir ou tracer des rosaces avec des roues dentées.',
    'الرسم الحر أو تلوين الصور أو الرسم في المرآة أو الرسم بعجلات مسننة.',
  ),
  schema: zPaintConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zPaintConfig.parse({
      ...startingConfig('paint', catalog, preset),
      stampIds: resources.filter(isPicture).map(({ id }) => id).slice(0, 40),
      sceneIds: resources.filter(({ kind }) => kind === 'background').map(({ id }) => id).slice(0, 8),
    }),
  instructions: ({ mode }) => INSTRUCTIONS[mode],
  resourceIds: ({ stampIds, sceneIds }) => [...stampIds, ...sceneIds],

  slots: [
    {
      id: 'stamps',
      label: text('Stamps', 'Tampons', 'أختام'),
      help: text(
        'Children can stamp these pictures onto their painting: at most as many at a time as there are colours. Without any, there are stars, hearts and flowers.',
        'Les enfants peuvent tamponner ces images sur leur peinture : au plus autant à la fois que de couleurs. Sans image, il y a des étoiles, des cœurs et des fleurs.',
        'يستطيع الأطفال أن يختموا بهذه الصور على لوحتهم، ولا يزيد عددها في كل مرة على عدد الألوان. وإن لم توجد صور، تظهر نجوم وقلوب وزهور.',
      ),
      kinds: PICTURE_KINDS,
      min: 0,
      max: 40,
      needs: (config) => (isCanvas(config) ? 0 : null),
      get: (config) => config.stampIds,
      set: (config, stampIds) => ({ ...config, stampIds }),
    },
    {
      id: 'scenes',
      label: text('Scenes under the painting', 'Décors sous la peinture', 'مشاهد تحت الرسم'),
      help: text(
        'Children can paint on top of these scenes in free painting.',
        'En peinture libre, les enfants peuvent peindre sur ces décors.',
        'في الرسم الحر يستطيع الأطفال أن يرسموا فوق هذه المشاهد.',
      ),
      kinds: ['background'],
      min: 0,
      max: 8,
      needs: ({ mode }) => (mode === 'free' ? 0 : null),
      get: (config) => config.sceneIds,
      set: (config, sceneIds) => ({ ...config, sceneIds }),
    },
  ],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('What children do', 'Ce que font les enfants', 'ما يفعله الأطفال'),
      options: [
        { value: 'free', label: text('Paint freely', 'Peindre librement', 'الرسم الحر') },
        { value: 'color-in', label: text('Colour a picture in', 'Colorier un dessin', 'تلوين صورة') },
        { value: 'mirror', label: text('Paint in a mirror', 'Peindre en miroir', 'الرسم في المرآة') },
        { value: 'wheels', label: text('Draw with toothed wheels', 'Dessiner avec des roues dentées', 'الرسم بعجلات مسننة') },
      ],
      get: (config) => config.mode,
      set: (config, value) => ({ ...config, mode: value as PaintMode }),
    },
    {
      id: 'pictures', type: 'multi',
      label: text('Pictures to colour in', 'Dessins à colorier', 'صور للتلوين'),
      help: text('Without a choice, each level brings pictures that suit it.', 'Sans choix, chaque niveau propose des dessins adaptés.', 'إن لم تختر شيئًا، يقدم كل مستوى صورًا تناسبه.'),
      visible: ({ mode }) => mode === 'color-in',
      options: PICTURE_IDS.map((value) => ({ value, label: adult(ALBUM[value].name) })),
      get: (config) => config.pictures,
      set: (config, value) => ({ ...config, pictures: value as PictureId[] }),
    },
    {
      id: 'parts', type: 'choice', level: true,
      label: text('The mirror shows', 'Le miroir montre', 'تعرض المرآة'),
      visible: ({ mode }) => mode === 'mirror',
      options: [
        { value: '2', label: text('Two halves', 'Deux moitiés', 'نصفين') },
        { value: '4', label: text('Four parts', 'Quatre parties', 'أربعة أجزاء') },
        { value: '8', label: text('Eight parts, like a kaleidoscope', 'Huit parties, comme un kaléidoscope', 'ثمانية أجزاء مثل المشكال') },
      ],
      get: (config, level) => `${config.levels[level].parts}`,
      set: (config, value, level) => setLevel(config, level, { parts: Number(value) as Parts }),
    },
    {
      id: 'tools', type: 'multi', level: true,
      label: text('Tools', 'Outils', 'الأدوات'),
      visible: isCanvas,
      options: [
        { value: 'paint', label: text('Thick paint', 'Peinture épaisse', 'طلاء سميك') },
        { value: 'crayon', label: text('Wax crayon', 'Crayon de cire', 'قلم شمعي') },
        { value: 'spray', label: text('Spray can', 'Bombe de peinture', 'بخاخ') },
        { value: 'rainbow', label: text('Rainbow brush', 'Pinceau arc-en-ciel', 'فرشاة قوس قزح') },
        { value: 'fill', label: text('Bucket that fills an area', 'Pot qui remplit une surface', 'دلو يملأ مساحة') },
        { value: 'shapes', label: text('Shapes', 'Formes', 'الأشكال') },
        { value: 'stamps', label: text('Stamps', 'Tampons', 'الأختام') },
        { value: 'eraser', label: text('Eraser', 'Gomme', 'ممحاة') },
      ],
      get: (config, level) => config.levels[level].tools,
      set: (config, value, level) => setLevel(config, level, { tools: value as ToolId[] }),
    },
    {
      id: 'wheels', type: 'number', level: true, min: 2, max: 8,
      label: text('Wheels to choose from', 'Roues proposées', 'عدد العجلات'),
      visible: ({ mode }) => mode === 'wheels',
      get: (config, level) => config.levels[level].wheels,
      set: (config, wheels, level) => setLevel(config, level, { wheels }),
    },
    {
      id: 'colors', type: 'number', level: true, min: 4, max: COLOR_IDS.length,
      label: text('Colours', 'Couleurs', 'عدد الألوان'),
      get: (config, level) => config.levels[level].colors,
      set: (config, colors, level) => setLevel(config, level, { colors }),
    },
    {
      id: 'paper', type: 'choice', advanced: true,
      label: text('Paper at the beginning', 'Papier au début', 'الورقة في البداية'),
      visible: ({ mode }) => mode !== 'color-in',
      options: [
        { value: 'white', label: text('White', 'Blanc', 'بيضاء') },
        { value: 'night', label: text('Dark, like the night', 'Sombre, comme la nuit', 'داكنة كالليل') },
        { value: 'scene', label: text('The first scene', 'Le premier décor', 'المشهد الأول') },
      ],
      get: (config) => config.paper,
      set: (config, value) => ({ ...config, paper: value as PaperKind }),
    },
    {
      id: 'rounds', type: 'number', level: true, advanced: true, min: 1, max: 20,
      label: text('Paintings', 'Peintures', 'عدد الرسوم'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: ({ mode, paper, sceneIds }) => {
    if (paper !== 'scene' || mode === 'color-in') return [];
    if (mode !== 'free') {
      return [{
        level: 'warning',
        message: text(
          'Scenes lie under the sheet only in free painting. Here children work on white paper.',
          'Les décors n’apparaissent qu’en peinture libre. Ici, les enfants travaillent sur du papier blanc.',
          'لا تظهر المشاهد تحت الورقة إلا في الرسم الحر. هنا يعمل الأطفال على ورقة بيضاء.',
        ),
      }];
    }
    return sceneIds.length === 0
      ? [{
          level: 'warning', slotId: 'scenes',
          message: text(
            'Choose a scene, or the painting begins on white paper.',
            'Choisissez un décor, sinon la peinture commence sur du papier blanc.',
            'اختر مشهدًا، وإلا بدأ الرسم على ورقة بيضاء.',
          ),
        }]
      : [];
  },
  plan: (config, ctx) => {
    const level = forLevel(config.levels, ctx.difficulty);
    const rounds = clamp(ctx.rules.rounds ?? level.rounds, 1, 50);
    if (config.mode === 'color-in') return planColorIn(config, ctx, rounds);
    if (isCanvas(config)) return planCanvas(config, ctx, rounds);
    const paper = config.paper === 'night' ? 'night' : 'white';
    return Array.from({ length: rounds }, () => ({ mode: 'wheels', colors: colorsFor(level.colors), paper, wheels: level.wheels }));
  },

  suggest: ({ resources, catalog }) => {
    const stamps = resources.filter(isPicture);
    if (stamps.length === 0) return { ideas: [], missing: [] };
    return {
      ideas: [
        {
          id: 'paint:stamps', templateId: 'free-painting', engineId: 'paint',
          title: text('Paint and stamp', 'Peins et tamponne', 'لِنَرْسُمْ وَنَخْتِمْ'),
          reason: text('The pictures become stamps for a painting.', 'Les images deviennent des tampons pour une peinture.', 'تصبح الصور أختامًا للرسم.'),
          config: paint.createConfig({ resources: stamps, catalog }),
          score: 0.3,
        },
      ],
      missing: [],
    };
  },
  retheme: (config, stampIds) => (config.mode === 'free' ? { ...config, stampIds: stampIds.slice(0, 40) } : null),
  printable: ({ mode }) => mode === 'color-in' || mode === 'mirror',
  help: () => 'none',
};
