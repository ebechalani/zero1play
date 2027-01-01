import { forLevel, type ConfigIssue, type Difficulty, type EngineLogic, type Rng } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import { GATES, inputs, settings, shines, ways, type Gate, type Node } from './gates.ts';
import { GATE_NAMES, PART_NAMES, TASK_NAMES } from './labels.ts';
import { FREE_KINDS, TASK_IDS, TASKS, type FreeKind, type TaskId } from './names.ts';
import { isConsumer } from './parts.ts';

const MODES = ['light', 'gates', 'free'] as const;
const ASKS = ['switches', 'doors', 'rows'] as const;

/** An empty list means: what this level usually has. */
const some = <T extends string>(names: readonly T[]) =>
  z
    .array(z.enum(names as readonly [T, ...T[]]))
    .max(names.length)
    .transform((list) => [...new Set(list as T[])]);

const zCircuitConfig = z.object({
  /** Repair a circuit, find out what lets a signal through, or build freely. */
  mode: z.enum(MODES).default('light'),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(12),
      /** Of `light`. */
      tasks: some(TASK_IDS),
      /** Of `gates`: find the right switches, find the right door, or both with several doors. */
      ask: z.enum(ASKS),
      doors: some(GATES),
      /** Of `free`. */
      parts: some(FREE_KINDS),
    },
    {
      1: { rounds: 4, tasks: [...TASKS[1]], ask: 'switches', doors: [...GATES], parts: ['wire', 'corner', 'battery', 'lamp', 'switch', 'motor'] },
      2: { rounds: 5, tasks: [...TASKS[2]], ask: 'doors', doors: ['and', 'or', 'xor', 'nand'], parts: ['wire', 'corner', 'tee', 'battery', 'lamp', 'switch', 'push', 'motor', 'buzzer'] },
      3: { rounds: 5, tasks: [...TASKS[3]], ask: 'rows', doors: [...GATES], parts: [...FREE_KINDS] },
    },
  ),
});
export type CircuitConfig = z.output<typeof zCircuitConfig>;

export interface LightRound {
  mode: 'light';
  task: TaskId;
  seed: number;
}
export interface GatesRound {
  mode: 'gates';
  /** Find every way to let the lamp shine, or the door that belongs to the table. */
  ask: 'switches' | 'door';
  switches: number;
  /** How they are set in the beginning. The lamp is dark. */
  start: boolean[];
  nodes: Node[];
  /** Where a door is missing. */
  gap: number | null;
  choices: Gate[];
}
export interface FreeRound {
  mode: 'free';
  parts: FreeKind[];
  /** What lies on the board already: 1 is nearly finished, 2 a beginning, 3 nothing. */
  start: Difficulty;
}
export type CircuitRound = LightRound | GatesRound | FreeRound;

const orAll = <T>(chosen: readonly T[], usual: readonly T[]) => (chosen.length > 0 ? chosen : usual);

/** Every kind of task comes once before one comes again, and the easy ones come first. */
function lightRounds(tasks: readonly TaskId[], count: number, rng: Rng, shuffle: boolean): LightRound[] {
  const rounds: TaskId[] = [];
  while (rounds.length < count) {
    const share = Math.min(count - rounds.length, tasks.length);
    const chosen = shuffle ? rng.sample(tasks, share) : tasks.slice(0, share);
    rounds.push(...(shuffle ? TASK_IDS.filter((id) => chosen.includes(id)) : chosen));
  }
  return rounds.map((task) => ({ mode: 'light', task, seed: rng.int(1, 1e9) }));
}

const A = { switch: 0 };
const B = { switch: 1 };
const C = { switch: 2 };
const FIRST = { door: 0 };

function gatesRound(nodes: Node[], gap: number | null, pool: readonly Gate[], choices: number, rng: Rng): GatesRound {
  const switches = 1 + Math.max(...nodes.flatMap(({ from }) => from.map((source) => ('switch' in source ? source.switch : 0))));
  // All off, or, when the lamp shines then, the first setting in which it is dark.
  const start = settings(switches).find((setting) => !shines(nodes, setting))!;
  if (gap === null) return { mode: 'gates', ask: 'switches', switches, start, nodes, gap, choices: [] };
  const right = nodes[gap].gate;
  const others = rng.sample(pool.filter((gate) => gate !== right), choices - 1);
  return { mode: 'gates', ask: 'door', switches, start, nodes, gap, choices: GATES.filter((gate) => gate === right || others.includes(gate)) };
}

const EASY_FIRST: Gate[][] = [['and', 'or'], ['not'], ['xor', 'nand']];

function gatesRounds(ask: (typeof ASKS)[number], doors: readonly Gate[], count: number, rng: Rng, shuffle: boolean): GatesRound[] {
  const pairs: readonly Gate[] = orAll<Gate>(doors.filter((gate) => inputs(gate) === 2), ['and', 'or']);
  const pool = [...new Set<Gate>([...pairs, 'and', 'or', 'xor'])];
  /** The easy ones first, and yet not the same game every day. */
  const mixed = (gates: readonly Gate[]) => (shuffle ? EASY_FIRST.flatMap((step) => rng.shuffle(step.filter((gate) => gates.includes(gate)))) : gates);
  const order = mixed(pairs);
  const singles = mixed(doors);
  const pair = (i: number) => order[i % order.length];
  const single = (gate: Gate): Node[] => [{ gate, from: inputs(gate) === 1 ? [A] : [A, B] }];
  return Array.from({ length: count }, (_, i): GatesRound => {
    if (ask === 'switches') return gatesRound(single(singles[i % singles.length]), null, [], 0, rng);
    if (ask === 'doors') return gatesRound(single(pair(i)), 0, pool, Math.min(i === 0 ? 2 : 3, pool.length), rng);
    const not = (from: Node['from'][number]): Node => ({ gate: 'not', from: [from] });
    const gate = pair(i);
    switch (i % 5) {
      case 0:
      case 3: {
        // Three switches. Not too many ways, or it becomes a chore, and never one that ignores the third switch.
        const all = pairs.flatMap((first) => pairs.map((second): Node[] => [{ gate: first, from: [A, B] }, { gate: second, from: [FIRST, C] }]));
        const good = all.filter((nodes) => ways(nodes, 3).length <= 3);
        const simple: Node[] = [{ gate: 'or', from: [A, B] }, { gate: 'and', from: [FIRST, C] }];
        return gatesRound(good.length > 0 ? rng.pick(good) : simple, null, [], 0, rng);
      }
      case 1:
        return gatesRound([{ gate, from: [A, B] }, not(FIRST)], 0, pool, 3, rng);
      case 2:
        return gatesRound([not(A), { gate, from: [FIRST, B] }], 1, pool, 3, rng);
      default:
        return gatesRound([not(A), not(B), { gate, from: [FIRST, { door: 1 }] }], 2, pool, Math.min(4, pool.length), rng);
    }
  });
}

const optionsOf = <T extends string>(ids: readonly T[], names: Record<T, ReturnType<typeof text>>) => ids.map((value) => ({ value, label: names[value] }));
const patch = (config: CircuitConfig, level: Difficulty, values: Partial<CircuitConfig['levels'][Difficulty]>) => setLevel(config, level, values);

/** Where the game does something else than what was chosen, because what was chosen makes no game. */
function problems({ mode, levels }: CircuitConfig): ConfigIssue[] {
  const warn = (en: string, fr: string, ar: string): ConfigIssue => ({ level: 'warning', message: text(en, fr, ar) });
  return ([1, 2, 3] as const).flatMap((level) => {
    const { tasks, ask, doors, parts } = levels[level];
    const chosen: readonly string[] = mode === 'light' ? tasks : mode === 'gates' ? doors : parts;
    if (chosen.length === 0) return warn(`Level ${level}: nothing is chosen, so the game takes what this level usually has.`, `Niveau ${level} : rien n’est choisi, le jeu prend donc le contenu habituel de ce niveau.`, `المستوى ${level}: لم يتم اختيار شيء، لذلك تستخدم اللعبة المحتوى المعتاد لهذا المستوى.`);
    if (mode === 'gates' && ask !== 'switches' && !doors.some((gate) => inputs(gate) === 2)) return warn(`Level ${level}: this task needs a gate for two signals. NOT alone is not enough, so the game takes AND and OR.`, `Niveau ${level} : cette tâche demande une porte à deux signaux. NON ne suffit pas, le jeu prend donc ET et OU.`, `المستوى ${level}: تحتاج هذه المهمة إلى بوابة لإشارتين. بوابة النفي وحدها لا تكفي، لذلك تستخدم اللعبة «و» و«أو».`);
    // On the other levels a battery and a lamp lie on the board already.
    const works = parts.includes('battery') && parts.some((kind) => isConsumer(kind));
    if (mode === 'free' && level === 3 && !works) return warn('Level 3 begins with an empty board: without a battery and something that works with it, such as a lamp, nothing happens.', 'Le niveau 3 commence avec un plateau vide : sans pile et sans élément à alimenter, comme une lampe, il ne se passe rien.', 'يبدأ المستوى 3 بلوحة فارغة: من دون بطارية وشيء يعمل بها، مثل المصباح، لا يحدث شيء.');
    return [];
  });
}

export const circuit: EngineLogic<CircuitConfig, CircuitRound> = {
  id: 'circuit',
  version: '1.0.0',
  name: text('Electric circuits', 'Circuits électriques', 'الدَّوَائِرُ الْكَهْرَبَائِيَّة'),
  description: text(
    'Close circuits with batteries, lamps and switches, or find out how logic gates work.',
    'Fermer des circuits avec des piles, des lampes et des interrupteurs, ou découvrir les portes logiques.',
    'إغلاق دوائر كهربائية ببطاريات ومصابيح ومفاتيح، أو اكتشاف البوابات المنطقية.',
  ),
  schema: zCircuitConfig,

  createConfig: ({ catalog, preset }) => zCircuitConfig.parse(startingConfig('circuit', catalog, preset)),
  instructions: ({ mode }, _difficulty, round) =>
    round?.mode === 'gates'
      ? round.ask === 'door'
        ? text('Which door fits the table?', 'Quelle porte va avec le tableau ?', 'أَيُّ بَابٍ يُنَاسِبُ الْجَدْوَل؟')
        : text('Find every way to light the lamp!', 'Trouve toutes les façons d’allumer la lampe !', 'لِنَبْحَثْ عَنْ كُلِّ الطُّرُقِ لِإِضَاءَةِ الْمِصْبَاح!')
      : mode === 'light'
      ? text('Let the current flow!', 'Fais passer le courant !', 'لِنَجْعَلِ التَّيَّارَ يَسْرِي!')
      : mode === 'gates'
        ? text('Open the doors and light the lamp!', 'Ouvre les portes et allume la lampe !', 'لِنَفْتَحِ الْأَبْوَابَ وَنُضِئِ الْمِصْبَاح!')
        : text('Build whatever you like!', 'Construis ce que tu veux !', 'لِنَبْنِ مَا نُحِبّ!'),
  resourceIds: () => [],

  slots: [],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('What children do', 'Ce que font les enfants', 'ما يفعله الأطفال'),
      options: [
        { value: 'light', label: text('Complete a circuit', 'Compléter un circuit', 'إكمال دائرة كهربائية') },
        { value: 'gates', label: text('Logic gates', 'Portes logiques', 'البوابات المنطقية') },
        { value: 'free', label: text('Build freely', 'Construire librement', 'البناء الحر') },
      ],
      get: (config) => config.mode,
      set: (config, value) => ({ ...config, mode: value as CircuitConfig['mode'] }),
    },
    {
      id: 'tasks', type: 'multi', level: true,
      visible: ({ mode }) => mode === 'light',
      label: text('Tasks', 'Tâches', 'المهام'),
      options: optionsOf(TASK_IDS, TASK_NAMES),
      get: (config, level) => config.levels[level].tasks,
      set: (config, tasks, level) => patch(config, level, { tasks: tasks as TaskId[] }),
    },
    {
      id: 'ask', type: 'choice', level: true,
      visible: ({ mode }) => mode === 'gates',
      label: text('Task', 'Tâche', 'المهمة'),
      options: [
        { value: 'switches', label: text('Which switches must be on?', 'Quels interrupteurs faut-il fermer ?', 'أي المفاتيح يجب تشغيلها؟') },
        { value: 'doors', label: text('Which gate fits the table?', 'Quelle porte correspond au tableau ?', 'أي بوابة تناسب الجدول؟') },
        { value: 'rows', label: text('Two or three gates in a row', 'Deux ou trois portes à la suite', 'بوابتان أو ثلاث متتالية') },
      ],
      get: (config, level) => config.levels[level].ask,
      set: (config, value, level) => patch(config, level, { ask: value as (typeof ASKS)[number] }),
    },
    {
      id: 'doors', type: 'multi', level: true,
      visible: ({ mode }) => mode === 'gates',
      label: text('Gates', 'Portes', 'البوابات'),
      options: optionsOf(GATES, GATE_NAMES),
      get: (config, level) => config.levels[level].doors,
      set: (config, doors, level) => patch(config, level, { doors: doors as Gate[] }),
    },
    {
      id: 'parts', type: 'multi', level: true,
      visible: ({ mode }) => mode === 'free',
      label: text('Parts to build with', 'Éléments à disposition', 'القطع المتاحة'),
      options: optionsOf(FREE_KINDS, PART_NAMES),
      get: (config, level) => config.levels[level].parts,
      set: (config, parts, level) => patch(config, level, { parts: parts as FreeKind[] }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 12,
      label: text('Rounds', 'Manches', 'الجولات'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => patch(config, level, { rounds }),
    },
  ],

  validate: problems,
  plan: (config, { difficulty, rules, rng }) => {
    const level = forLevel(config.levels, difficulty);
    const usual = zCircuitConfig.parse({}).levels[difficulty];
    const count = rules.rounds ?? level.rounds;
    if (config.mode === 'light') return lightRounds(orAll(level.tasks, usual.tasks), count, rng, rules.shuffle);
    if (config.mode === 'gates') return gatesRounds(level.ask, orAll(level.doors, usual.doors), count, rng, rules.shuffle);
    const chosen = orAll(level.parts, usual.parts);
    return Array.from({ length: count }, () => ({ mode: 'free', parts: FREE_KINDS.filter((kind) => chosen.includes(kind)), start: difficulty }));
  },

  suggest: () => ({ ideas: [], missing: [] }),
  help: ({ mode }) => (mode === 'free' ? 'none' : 'answer'),
  printable: ({ mode }) => mode !== 'free',
};
