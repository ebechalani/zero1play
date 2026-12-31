import { forLevel, PICTURE_KINDS, type EngineLogic, type LocalizedText, type PlanContext, type Resource } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, distractors, isPicture, text, tooFew, uniqueByName } from '../kit/pictures.ts';
import { dealLoads } from './loads.ts';
import { settings } from './settings.ts';

/** `same`: the train again. `backwards`: the last wagon comes first. `neighbours`: who was behind this one, or in front of it? */
export const TASKS = ['same', 'backwards', 'neighbours'] as const;
export type Task = (typeof TASKS)[number];
/** The fewest pictures that make a train and leave somebody over in the shed. */
export const FEWEST = 4;

const zTrainConfig = z.object({
  /** Our own wagons with their loads, or open wagons that carry pictures. */
  wagons: z.enum(['loads', 'pictures']).default('loads'),
  items: zIds(60),
  levels: zLevels(
    {
      /** Trains grow from the first round to the last. */
      first: z.number().int().min(2).max(7),
      last: z.number().int().min(2).max(7),
      /** All wagons in the shed. There is always at least one that was not in the train. */
      shed: z.number().int().min(3).max(10),
      /** The others in the shed look like those of the train. */
      similar: z.boolean(),
      /** They take turns. */
      tasks: z.array(z.enum(TASKS)).min(1).max(TASKS.length),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { first: 2, last: 3, shed: 4, similar: false, tasks: ['same'], rounds: 4 },
      2: { first: 4, last: 4, shed: 6, similar: true, tasks: ['same'], rounds: 4 },
      3: { first: 5, last: 6, shed: 8, similar: true, tasks: ['same', 'backwards', 'neighbours'], rounds: 5 },
    },
  ),
});
export type TrainConfig = z.output<typeof zTrainConfig>;

/** One question about neighbours: which wagon belongs to `place`, right beside the one at `clue`? Places count from the locomotive. */
export interface Step {
  place: number;
  clue: number;
}

export interface TrainRound {
  task: Task;
  /** Ids of loads or of pictures, from the locomotive to the end, as the train stands in the station. */
  train: string[];
  /** Everything to choose from, in the order in which it stands in the shed. */
  shed: string[];
  /** What is asked, one after the other. Empty when the whole train has to be built. */
  steps: Step[];
  /** The task is not the one of the round before, so somebody has to say it. */
  isNew: boolean;
  /** The level has several tasks, so the instruction leaves open which one it is. */
  isMixed: boolean;
}

/** What belongs to which place when the train is built. */
export const orderOf = ({ task, train }: Pick<TrainRound, 'task' | 'train'>) => (task === 'backwards' ? [...train].reverse() : train);
/** The places that a child fills, in the order in which they wait. */
export const askedIn = ({ steps, train }: Pick<TrainRound, 'steps' | 'train'>) => (steps.length > 0 ? steps.map(({ place }) => place) : train.map((_, place) => place));

/** Pairs of neighbours that share no wagon, so that no question gives the answer to another one. */
function askNeighbours({ rng }: PlanContext, wagons: number): Step[] {
  const start = wagons % 2 === 0 ? 0 : rng.int(0, 1);
  const pairs = Array.from({ length: Math.min(3, Math.floor(wagons / 2)) }, (_, i) => start + i * 2);
  // The first question is always the easier word: behind.
  return rng.shuffle(pairs).map((at, i) => (i === 0 || rng.int(0, 1) === 0 ? { clue: at, place: at + 1 } : { clue: at + 1, place: at }));
}

function plan(config: TrainConfig, ctx: PlanContext): TrainRound[] {
  const { rng, rules, difficulty, lang } = ctx;
  const level = forLevel(config.levels, difficulty);
  const rounds = rules.rounds ?? level.rounds;
  const usesPictures = config.wagons === 'pictures';
  const pictures = usesPictures ? uniqueByName(available(config.items, ctx), lang) : [];
  if (usesPictures && pictures.length < FEWEST) return [];
  const row = rules.shuffle ? rng.shuffle(pictures) : pictures;
  let used = 0;

  const deal = (wagons: number, others: number, similar: boolean): { train: string[]; others: string[] } => {
    if (!usesPictures) return dealLoads(rng, { wagons, others, similar });
    // One picture after the other, so that all of them get their turn.
    const train = Array.from({ length: wagons }, (_, i): Resource => row[(used + i) % row.length]);
    used += wagons;
    const pool = pictures.filter((picture) => !train.includes(picture));
    return { train: train.map(({ id }) => id), others: distractors(rng, rng.pick(train), pool, others, { lang, similar }).map(({ id }) => id) };
  };

  return Array.from({ length: rounds }, (_, index): TrainRound => {
    const effort = rounds > 1 ? index / (rounds - 1) : 0;
    const task = level.tasks[index % level.tasks.length];
    const most = usesPictures ? pictures.length : Infinity;
    const wagons = Math.min(Math.round(level.first + (level.last - level.first) * effort), most - 1);
    const steps = task === 'neighbours' ? askNeighbours(ctx, wagons) : [];
    // Whoever stands in the train to be seen is not in the shed, and somebody else is there instead.
    const others = Math.max(1, level.shed - wagons) + steps.length;
    const dealt = deal(wagons, Math.min(others, most - wagons), level.similar);
    const seen = steps.map(({ clue }) => dealt.train[clue]);
    return {
      task,
      train: dealt.train,
      shed: rng.shuffle([...dealt.train.filter((id) => !seen.includes(id)), ...dealt.others]),
      steps,
      isNew: index > 0 && task !== level.tasks[(index - 1) % level.tasks.length],
      isMixed: level.tasks.length > 1,
    };
  });
}

const INSTRUCTIONS: Record<Task, LocalizedText> = {
  same: text('Look closely at the train. Then we build it again!', 'Regarde bien le train. Ensuite, on le reconstruit !', 'نَنْظُرُ جَيِّدًا إِلَى الْقِطَارِ، ثُمَّ نَبْنِيهِ مِنْ جَدِيد!'),
  backwards: text(
    'Look closely at the train. Then we build it backwards!',
    'Regarde bien le train. Ensuite, on le reconstruit à l’envers !',
    'نَنْظُرُ جَيِّدًا إِلَى الْقِطَارِ، ثُمَّ نَبْنِيهِ بِالْعَكْس!',
  ),
  neighbours: text('Look closely at the train. Who is behind whom?', 'Regarde bien le train. Qui est derrière qui ?', 'نَنْظُرُ جَيِّدًا إِلَى الْقِطَار. مَنْ يَقِفُ خَلْفَ مَنْ؟'),
};
const ANY_TASK = text('Look closely at the train!', 'Regarde bien le train !', 'نَنْظُرُ جَيِّدًا إِلَى الْقِطَار!');
export const instructionOf = (task: Task) => INSTRUCTIONS[task];

export const train: EngineLogic<TrainConfig, TrainRound> = {
  id: 'train',
  version: '1.0.0',
  name: text('Build the train', 'Le train à reconstruire', 'لِنُرَكِّبِ الْقِطَار'),
  description: text(
    'Children look at a train, send it off and build it again from memory.',
    'Les enfants observent un train, le font partir et le reconstruisent de mémoire.',
    'ينظر الأطفال إلى قطار، ثم يغادر، فيعيدون تركيبه من الذاكرة.',
  ),
  schema: zTrainConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zTrainConfig.parse({ ...startingConfig('train', catalog, preset), items: resources.filter(isPicture).slice(0, 60).map(({ id }) => id) }),
  instructions: ({ levels }, difficulty) => {
    const { tasks } = forLevel(levels, difficulty);
    return tasks.length > 1 ? ANY_TASK : INSTRUCTIONS[tasks[0]];
  },
  resourceIds: (config) => (config.wagons === 'pictures' ? config.items : []),

  slots: [
    {
      id: 'items',
      label: text('What the train carries', 'Ce que le train transporte', 'حمولة القطار'),
      help: text(
        'Any pictures: animals, fruit, vehicles. At least eight for the hardest level.',
        'N’importe quelles images : animaux, fruits, véhicules. Au moins huit pour le niveau difficile.',
        'أي صور: حيوانات أو فواكه أو مركبات. ثماني صور على الأقل للمستوى الصعب.',
      ),
      kinds: [...PICTURE_KINDS],
      min: FEWEST,
      max: 60,
      needs: ({ wagons }) => (wagons === 'pictures' ? FEWEST : null),
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings,

  validate: (config, ctx) => (config.wagons === 'pictures' ? tooFew(config.items, ctx, FEWEST) : []),
  plan,

  suggest: ({ resources, catalog }) => {
    const pictures = resources.filter(isPicture);
    if (pictures.length < FEWEST) return { ideas: [], missing: [] };
    return {
      ideas: [
        {
          id: 'train:pictures', templateId: 'the-loaded-train', engineId: 'train',
          title: text('Who rides on the train?', 'Qui voyage dans le train ?', 'مَنْ يَرْكَبُ الْقِطَار؟'),
          reason: text('A train can carry any pictures.', 'Un train peut transporter n’importe quelles images.', 'يستطيع القطار حمل أي صور.'),
          config: train.createConfig({ resources: pictures, catalog, preset: { wagons: 'pictures' } }) as unknown as Record<string, unknown>,
          score: 0.45,
        },
      ],
      missing: [],
    };
  },
  // What rides on the wagons does not matter for remembering its place, so a theme may change it.
  retheme: (config, objectIds) => (config.wagons === 'pictures' && objectIds.length >= FEWEST ? { ...config, items: objectIds.slice(0, 60) } : null),
};
