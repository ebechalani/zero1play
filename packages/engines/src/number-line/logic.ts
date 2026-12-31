import { forLevel, type EngineLogic, type LocalizedText, type Resource, type Rng } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, text } from '../kit/pictures.ts';
import { isWritten, makeLine, makeOpen, marksOf, type Line } from './line.ts';
import { makeJump, WAYS, type JumpRound, type Way } from './pond.ts';
import { makeStreet, type StreetRound } from './street.ts';

export const MODES = ['neighbours', 'read', 'place', 'jump'] as const;
export type Mode = (typeof MODES)[number];

const STEPS = [1, 2, 5, 10];
/** The largest numbers that make sense. */
const LINES = ['10', '20', '50', '100', '1000'];
const PONDS = ['10', '20', '50', '100'];

const zNumberLineConfig = z.object({
  mode: z.enum(MODES).default('neighbours'),
  /** 0.1, 0.2, 0.3 … instead of whole numbers, on the ruler. */
  tenths: z.boolean().default(false),
  /** What waits at the end of the jumps. Without pictures there is a shell. */
  items: zIds(40),
  levels: zLevels(
    {
      max: z.number().int().min(10).max(1000),
      steps: z.array(z.number().int().min(1).max(10)).min(1).max(4).transform((steps) => STEPS.filter((step) => steps.includes(step))).pipe(z.array(z.number()).min(1)),
      houses: z.number().int().min(3).max(5),
      gaps: z.number().int().min(1).max(2),
      writing: z.enum(['all', 'some', 'steps']),
      open: z.boolean(),
      way: z.enum(WAYS),
      pond: z.number().int().min(10).max(100),
      back: z.boolean(),
      answer: z.enum(['choose', 'type']),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { max: 10, steps: [1], houses: 3, gaps: 1, writing: 'all', open: false, way: 'near', pond: 10, back: false, answer: 'choose', rounds: 6 },
      2: { max: 100, steps: [1], houses: 4, gaps: 1, writing: 'some', open: false, way: 'far', pond: 20, back: true, answer: 'choose', rounds: 7 },
      3: { max: 1000, steps: [1, 2, 5, 10], houses: 5, gaps: 2, writing: 'steps', open: true, way: 'ten', pond: 50, back: true, answer: 'type', rounds: 8 },
    },
  ),
});
export type NumberLineConfig = z.output<typeof zNumberLineConfig>;
export type NumberLineLevel = NumberLineConfig['levels'][1];

/** A flag stands on a line. Which number is it? */
export interface ReadRound {
  mode: 'read';
  line: Line;
  value: number;
  /** The number below the flag is hidden, although the others are written. */
  isHidden: boolean;
  choices: number[];
  answer: 'choose' | 'type';
}

/** A number looks for its place. */
export interface PlaceRound {
  mode: 'place';
  line: Line;
  value: number;
  isHidden: boolean;
  /** A line without marks, where close enough is right. */
  isOpen: boolean;
  /** How far beside the place is still right. 0 on a line with marks. */
  within: number;
}
export type NumberLineRound = StreetRound | ReadRound | PlaceRound | JumpRound;

const isThing = ({ kind }: Resource) => kind === 'object' || kind === 'animal' || kind === 'shape';
const isOnRuler = ({ mode }: NumberLineConfig) => mode === 'read' || mode === 'place';
const isMode = (mode: Mode) => (config: NumberLineConfig) => config.mode === mode;

/** Close enough, or exactly on the mark. */
export const isRightPlace = ({ value, within }: Pick<PlaceRound, 'value' | 'within'>, at: number) => Math.abs(at - value) <= within + 1e-9;

/** A number on a line with marks. On a line where everything is written the later ones are hidden. */
function markOn(rng: Rng, line: Line, progress: number, before: number | undefined) {
  const isAllWritten = line.written === line.step;
  const inner = marksOf(line).slice(1, -1).filter((mark) => isAllWritten || !isWritten(line, mark));
  // Beside a written number it is easy, and that is how it begins.
  const isBeside = (mark: number) => !isAllWritten && (isWritten(line, mark - line.step) || isWritten(line, mark + line.step));
  const others = inner.filter((mark) => mark !== before);
  const further = others.filter((mark) => progress > 0 && !isBeside(mark));
  return { value: rng.pick([further, others, inner].find((marks) => marks.length > 0)!), isHidden: isAllWritten && progress >= 0.5 };
}

/** What somebody reads who counts one too many, or thinks that every mark is one more. */
function misread(rng: Rng, line: Line, value: number, count: number): number[] {
  const { from, to, step, written } = line;
  const below = value - ((value - from) % written);
  const ones = below + (value - below) / step;
  const near = [value - step, value + step, value - 2 * step, value + 2 * step, ones, value - written, value + written];
  const far = marksOf(line);
  const possible = [...rng.shuffle(near), ...rng.shuffle(far)].filter((other) => other !== value && other >= from && other <= to);
  return rng.shuffle([value, ...[...new Set(possible)].slice(0, count - 1)]);
}

const INSTRUCTIONS = {
  neighbours: text('Which number lives here?', 'Quel nombre habite ici ?', 'أَيُّ عَدَدٍ يَسْكُنُ هُنَا؟'),
  missing: text('What is missing in this street?', 'Que manque-t-il dans cette rue ?', 'مَاذَا يَنْقُصُ فِي هٰذَا الشَّارِع؟'),
  read: text('Which number is the flag on?', 'Sur quel nombre est le drapeau ?', 'عَلَى أَيِّ عَدَدٍ يَقِفُ الْعَلَم؟'),
  place: text('Where does the flag go?', 'Où va le drapeau ?', 'أَيْنَ مَكَانُ الْعَلَم؟'),
  open: text('Where does this number belong?', 'Où va ce nombre ?', 'أَيْنَ مَكَانُ هٰذَا الْعَدَد؟'),
  jump: text('How many jumps is it?', 'Combien de sauts faut-il ?', 'إِلَى كَمْ قَفْزَةٍ نَحْتَاج؟'),
  ten: text('First to the ten, then to the end!', 'D’abord la dizaine, puis le bout !', 'أَوَّلًا إِلَى الْعَشَرَة، ثُمَّ إِلَى النِّهَايَة!'),
} satisfies Record<string, LocalizedText>;

export const numberLine: EngineLogic<NumberLineConfig, NumberLineRound> = {
  id: 'number-line',
  version: '1.0.0',
  name: text('On the number line', 'Sur la droite graduée', 'عَلَى خَطِّ الْأَعْدَاد'),
  description: text(
    'Children find out where numbers live: neighbours in a street, marks on a ruler, a flag to plant, and stones to jump over.',
    'Les enfants découvrent où habitent les nombres : voisins dans une rue, repères sur une règle, drapeau à planter et pierres à sauter.',
    'يكتشف الأطفال مكان الأعداد: جيران في شارع، وعلامات على مسطرة، وعلم يُغرس في مكانه، وحجارة للقفز فوقها.',
  ),
  schema: zNumberLineConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zNumberLineConfig.parse({ ...startingConfig('number-line', catalog, preset), items: resources.filter(isThing).map(({ id }) => id).slice(0, 40) }),
  instructions: ({ mode, levels }, difficulty) => {
    const level = forLevel(levels, difficulty);
    if (mode === 'neighbours') return level.gaps > 1 ? INSTRUCTIONS.missing : INSTRUCTIONS.neighbours;
    if (mode === 'place') return level.open ? INSTRUCTIONS.open : INSTRUCTIONS.place;
    if (mode === 'jump') return level.way === 'ten' && level.pond >= 20 ? INSTRUCTIONS.ten : INSTRUCTIONS.jump;
    return INSTRUCTIONS.read;
  },
  resourceIds: ({ items }) => items,

  slots: [
    {
      id: 'items',
      label: text('What waits at the end of the jumps', 'Ce qui attend au bout des sauts', 'ما ينتظر في نهاية القفزات'),
      help: text('Only the game with the jumps uses these pictures. Without any, a shell waits there.', 'Seul le jeu des sauts utilise ces images. Sans image, un coquillage attend au bout.', 'لعبة القفز وحدها تستخدم هذه الصور. من دون صور تنتظر هناك صدفة.'),
      kinds: ['object', 'animal', 'shape'],
      min: 0,
      max: 40,
      needs: ({ mode }) => (mode === 'jump' ? 0 : null),
      get: ({ items }) => items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('Game', 'Jeu', 'اللعبة'),
      options: [
        { value: 'neighbours', label: text('Houses in a street', 'Les maisons de la rue', 'بيوت في شارع') },
        { value: 'read', label: text('Read a number on the ruler', 'Lire un nombre sur la règle', 'قراءة عدد على المسطرة') },
        { value: 'place', label: text('Plant the flag', 'Planter le drapeau', 'غرس العلم') },
        { value: 'jump', label: text('Jump from stone to stone', 'Sauter de pierre en pierre', 'القفز من حجر إلى حجر') },
      ],
      get: ({ mode }) => mode,
      set: (config, mode) => ({ ...config, mode: mode as Mode }),
    },
    {
      id: 'max', type: 'choice', level: true, visible: (config) => config.mode !== 'jump',
      label: text('Largest number', 'Plus grand nombre', 'أكبر عدد'),
      options: LINES.map((value) => ({ value, label: text(value, value, value) })),
      get: ({ levels }, level) => String(levels[level].max),
      set: (config, max, level) => setLevel(config, level, { max: Number(max) }),
    },
    {
      id: 'steps', type: 'multi', level: true, visible: isMode('neighbours'),
      label: text('From house to house', 'D’une maison à l’autre', 'من بيت إلى بيت'),
      options: STEPS.map((step) => ({ value: String(step), label: text(`+${step}`, `+${step}`, `+${step}`) })),
      get: ({ levels }, level) => levels[level].steps.map(String),
      set: (config, steps, level) => (steps.length > 0 ? setLevel(config, level, { steps: steps.map(Number) }) : config),
    },
    {
      id: 'houses', type: 'number', level: true, min: 3, max: 5, visible: isMode('neighbours'),
      label: text('Houses in the street', 'Maisons dans la rue', 'عدد البيوت في الشارع'),
      get: ({ levels }, level) => levels[level].houses,
      set: (config, houses, level) => setLevel(config, level, { houses }),
    },
    {
      id: 'gaps', type: 'number', level: true, min: 1, max: 2, visible: isMode('neighbours'),
      label: text('Missing numbers at most', 'Nombres manquants au maximum', 'أكبر عدد من الأرقام الناقصة'),
      get: ({ levels }, level) => levels[level].gaps,
      set: (config, gaps, level) => setLevel(config, level, { gaps }),
    },
    {
      id: 'open', type: 'toggle', level: true, visible: isMode('place'),
      label: text('A line without marks', 'Une ligne sans repères', 'خط بلا علامات'),
      help: text('Children estimate the place. Close enough is right.', 'Les enfants estiment l’emplacement. À peu près juste, c’est juste.', 'يقدّر الأطفال المكان. ويكفي أن يكون قريبًا.'),
      get: ({ levels }, level) => levels[level].open,
      set: (config, open, level) => setLevel(config, level, { open }),
    },
    {
      id: 'writing', type: 'choice', level: true, visible: (config) => isOnRuler(config),
      label: text('Numbers on the ruler', 'Nombres sur la règle', 'الأعداد على المسطرة'),
      help: text('Has no effect on a line without marks.', 'Sans effet sur une ligne sans repères.', 'لا أثر له على خط بلا علامات.'),
      options: [
        { value: 'all', label: text('At every mark', 'À chaque repère', 'عند كل علامة') },
        { value: 'some', label: text('At every fifth or tenth mark', 'Tous les cinq ou dix repères', 'كل خمس أو عشر علامات') },
        { value: 'steps', label: text('Marks in steps of 2, 5, 25 or 50', 'Repères de 2 en 2, 5 en 5, 25 en 25 ou 50 en 50', 'علامات بخطوات 2 أو 5 أو 25 أو 50') },
      ],
      get: ({ levels }, level) => levels[level].writing,
      set: (config, writing, level) => setLevel(config, level, { writing: writing as NumberLineLevel['writing'] }),
    },
    {
      id: 'tenths', type: 'toggle', visible: (config) => isOnRuler(config),
      label: text('Tenths', 'Dixièmes', 'الأعشار'),
      help: text('Numbers such as 0.7 or 3.4, up to 10.', 'Des nombres comme 0,7 ou 3,4, jusqu’à 10.', 'أعداد مثل 0,7 أو 3,4 حتى 10.'),
      get: ({ tenths }) => tenths,
      set: (config, tenths) => ({ ...config, tenths }),
    },
    {
      id: 'way', type: 'choice', level: true, visible: isMode('jump'),
      label: text('How far it is', 'Distance à parcourir', 'طول الطريق'),
      options: [
        { value: 'near', label: text('Up to 6 jumps, with a die', 'Jusqu’à 6 sauts, avec un dé', 'حتى 6 قفزات، مع حجر نرد') },
        { value: 'far', label: text('Up to 10 jumps', 'Jusqu’à 10 sauts', 'حتى 10 قفزات') },
        { value: 'ten', label: text('First to the next ten, then on', 'D’abord jusqu’à la dizaine, puis plus loin', 'أولًا إلى العشرة التالية ثم أبعد') },
      ],
      get: ({ levels }, level) => levels[level].way,
      set: (config, way, level) => setLevel(config, level, { way: way as Way }),
    },
    {
      id: 'pond', type: 'choice', level: true, visible: isMode('jump'),
      label: text('Largest number', 'Plus grand nombre', 'أكبر عدد'),
      options: PONDS.map((value) => ({ value, label: text(value, value, value) })),
      get: ({ levels }, level) => String(levels[level].pond),
      set: (config, pond, level) => setLevel(config, level, { pond: Number(pond) }),
    },
    {
      id: 'back', type: 'toggle', level: true, visible: (config) => config.mode === 'jump',
      label: text('Also jump back', 'Sauter aussi en arrière', 'القفز إلى الخلف أيضًا'),
      help: text('Not on the way over the ten.', 'Pas quand on passe par la dizaine.', 'ليس عند المرور بالعشرة.'),
      get: ({ levels }, level) => levels[level].back,
      set: (config, back, level) => setLevel(config, level, { back }),
    },
    {
      id: 'answer', type: 'choice', level: true, visible: (config) => config.mode !== 'place',
      label: text('How children answer', 'Façon de répondre', 'طريقة الإجابة'),
      options: [
        { value: 'choose', label: text('Choose a number', 'Choisir un nombre', 'اختيار عدد') },
        { value: 'type', label: text('Type the number', 'Taper le nombre', 'كتابة العدد') },
      ],
      get: ({ levels }, level) => levels[level].answer,
      set: (config, answer, level) => setLevel(config, level, { answer: answer as NumberLineLevel['answer'] }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 20,
      label: text('Rounds', 'Manches', 'الجولات'),
      get: ({ levels }, level) => levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: () => [],
  plan: (config, { difficulty, rules, rng, resource }) => {
    const level = forLevel(config.levels, difficulty);
    const count = rules.rounds ?? level.rounds;
    const choices = difficulty === 1 ? 3 : 4;
    const pictures = rng.shuffle(available(config.items, { resource }).map(({ id }) => id));
    const wish = { max: level.max, writing: level.writing, tenths: config.tenths };
    const rounds: NumberLineRound[] = [];
    for (let i = 0; i < count; i++) {
      const progress = count > 1 ? i / (count - 1) : 0;
      const make = (): NumberLineRound => {
        if (config.mode === 'neighbours') return { mode: 'neighbours', ...makeStreet(rng, { ...level, choices }, progress), answer: level.answer };
        if (config.mode === 'jump') {
          const jump = makeJump(rng, { way: level.way, max: level.pond, back: level.back, choices }, progress);
          const answer = level.answer === 'type' ? 'type' : jump.way === 'near' ? 'dice' : 'choose';
          return { mode: 'jump', ...jump, answer, goalId: pictures.length > 0 ? pictures[i % pictures.length] : null };
        }
        const last = rounds.at(-1);
        const before = last && 'value' in last ? last.value : undefined;
        if (config.mode === 'place' && level.open) return { mode: 'place', ...makeOpen(rng, wish, progress), isHidden: false, isOpen: true };
        const line = makeLine(rng, wish, progress);
        const mark = markOn(rng, line, progress, before);
        if (config.mode === 'place') return { mode: 'place', line, ...mark, isOpen: false, within: 0 };
        return { mode: 'read', line, ...mark, choices: misread(rng, line, mark.value, choices), answer: level.answer };
      };
      let round = make();
      // The same question twice in a row would be dull.
      for (let tries = 0; tries < 8 && JSON.stringify(question(round)) === JSON.stringify(question(rounds.at(-1))); tries++) round = make();
      rounds.push(round);
    }
    return rounds;
  },

  suggest: ({ resources, catalog }) => {
    const things = resources.filter(isThing);
    if (things.length === 0) return { ideas: [], missing: [] };
    return {
      ideas: [
        {
          id: 'number-line:jump', templateId: 'how-many-jumps', engineId: 'number-line',
          title: text('How many jumps to get there?', 'Combien de sauts pour y arriver ?', 'كَمْ قَفْزَةً لِنَصِلَ إِلَى هُنَاك؟'),
          reason: text('Anything can wait at the end of the stones.', 'N’importe quoi peut attendre au bout des pierres.', 'يمكن لأي شيء أن ينتظر في آخر الحجارة.'),
          config: numberLine.createConfig({ resources: things, catalog, preset: { mode: 'jump' } }) as unknown as Record<string, unknown>,
          score: 0.3,
        },
      ],
      missing: [],
    };
  },
  // What waits at the end does not matter for counting the jumps.
  retheme: (config, objectIds) => (config.mode === 'jump' && objectIds.length > 0 ? { ...config, items: objectIds.slice(0, 40) } : null),
  printable: ({ mode }) => mode !== 'jump',
};

/** What a round asks, without what is around it. */
function question(round: NumberLineRound | undefined) {
  if (!round) return null;
  if (round.mode === 'neighbours') return round.gaps.map((gap) => round.houses[gap]);
  if (round.mode === 'jump') return round.legs.map(({ from, to }) => [from, to]);
  return round.value;
}
