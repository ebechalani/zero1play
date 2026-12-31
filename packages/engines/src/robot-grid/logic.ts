import { forLevel, zId, type Difficulty, type EngineLogic, type Resource } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { isPicture, text } from '../kit/pictures.ts';
import { ARROW_COMMANDS, breakProgram, countBlocks, DIRECTIONS, inventMap, runProgram, solve, solveWithRepeats, TURN_COMMANDS, type Block, type Command, type Control, type RobotMap } from './world.ts';

export const MAP_LIMITS = { cols: [2, 8], rows: [2, 6] } as const;
const zCell = z.object({ x: z.number().int().min(0).max(7), y: z.number().int().min(0).max(5) });
export const zRobotMap = z
  .object({
    level: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
    cols: z.number().int().min(MAP_LIMITS.cols[0]).max(MAP_LIMITS.cols[1]),
    rows: z.number().int().min(MAP_LIMITS.rows[0]).max(MAP_LIMITS.rows[1]),
    start: zCell.extend({ dir: z.enum(DIRECTIONS).default('right') }),
    goal: zCell,
    walls: z.array(zCell).max(40).default([]),
    items: z.array(zCell).max(5).default([]),
  })
  .refine((map) => [map.start, map.goal, ...map.walls, ...map.items].every((cell) => cell.x < map.cols && cell.y < map.rows), 'Something lies outside the map');
export type DrawnMap = z.output<typeof zRobotMap>;

export const zRobotConfig = z.object({
  /** Write a program, or repair one that has a mistake. */
  mode: z.enum(['program', 'debug']).default('program'),
  /** Null: `env.friend` walks, the mascot who does not explain the game. */
  robotId: zId.nullable().default(null),
  /** Null: a flag marks the goal. */
  goalId: zId.nullable().default(null),
  wallIds: zIds(12),
  itemId: zId.nullable().default(null),
  /** Maps drawn by a teacher. Levels without any get invented ones, new in every play. */
  maps: z.array(zRobotMap).max(40).default([]),
  levels: zLevels(
    {
      control: z.enum(['arrows', 'turns']),
      repeat: z.boolean(),
      cols: z.number().int().min(3).max(8),
      rows: z.number().int().min(2).max(6),
      walls: z.number().int().min(0).max(16),
      items: z.number().int().min(0).max(3),
      rounds: z.number().int().min(1).max(12),
    },
    {
      1: { control: 'arrows', repeat: false, cols: 4, rows: 3, walls: 2, items: 0, rounds: 4 },
      2: { control: 'turns', repeat: false, cols: 5, rows: 4, walls: 4, items: 1, rounds: 4 },
      3: { control: 'turns', repeat: true, cols: 6, rows: 5, walls: 6, items: 1, rounds: 4 },
    },
  ),
});
export type RobotConfig = z.output<typeof zRobotConfig>;

export interface RobotRound {
  map: RobotMap;
  control: Control;
  commands: Command[];
  repeat: boolean;
  /** What is on the string already: a program to repair, a ring to fill, or nothing. */
  starter: Block[];
  /** A shortest solution, for hints and for showing the answer. */
  solution: Block[];
  /** Room in the program tray. */
  maxBlocks: number;
  robotId: string | null;
  goalId: string | null;
  itemId: string | null;
  wallIds: string[];
}

type Task = Pick<RobotRound, 'map' | 'solution'>;
/** Two corridors feel like the same task, however long they are and wherever they lead. So neither the numbers of the repeats nor the directions count. */
function kindOf(program: Block[]): string {
  const known: string[] = [];
  const letter = (type: string) => (known.includes(type) ? known.indexOf(type) : known.push(type) - 1);
  return JSON.stringify(program.map((block) => (block.type === 'repeat' ? block.body.map(({ type }) => letter(type)) : letter(block.type))));
}

/** In the first round a ring waits for its beads, so that everybody finds out what it does. */
function firstRing(solution: Block[]): Block[] {
  const index = solution.findIndex(({ type }) => type === 'repeat');
  return index < 0 ? [] : [...solution.slice(0, index), { type: 'repeat', times: 2, body: [] }];
}

/** How many beads the string can take. At first there is plenty of room. Later a ring is needed where one makes the program shorter. */
function roomFor({ map, solution }: Task, needsRing: boolean): number {
  const [blocks, steps] = [countBlocks(solution), runProgram(map, solution).steps.length];
  const plenty = Math.max(8, blocks + 4, steps);
  return needsRing && blocks < steps ? Math.min(plenty, steps - 1) : plenty;
}

const levelNumber = (id: 'cols' | 'rows' | 'walls' | 'items' | 'rounds', label: ReturnType<typeof text>, min: number, max: number, advanced = true) => ({
  id,
  type: 'number' as const,
  level: true,
  advanced,
  label,
  min,
  max,
  get: (config: RobotConfig, level: Difficulty) => config.levels[level][id],
  set: (config: RobotConfig, value: number, level: Difficulty) => setLevel(config, level, { [id]: value }),
});
const single = (id: 'robotId' | 'goalId' | 'itemId') => ({
  min: 0,
  max: 1,
  get: (config: RobotConfig) => (config[id] ? [config[id]] : []),
  set: (config: RobotConfig, ids: string[]) => ({ ...config, [id]: ids[0] ?? null }),
});

export const robotGrid: EngineLogic<RobotConfig, RobotRound> = {
  id: 'robot-grid',
  version: '1.0.0',
  name: text('Robot coding', 'Programmer un robot', 'بَرْمَجَةُ الرُّوبُوت'),
  description: text('Give a robot commands so that it reaches its goal.', 'Guider un robot jusqu’à son but avec des commandes.', 'أعطِ الروبوت أوامر ليصل إلى هدفه.'),
  schema: zRobotConfig,

  createConfig: ({ resources, catalog, preset }) => {
    const pictures = resources.filter(isPicture);
    const isRobot = (resource: Resource) => resource.kind === 'character' || resource.tags.includes('robot') || resource.id === 'robot';
    const robot = pictures.find(isRobot);
    const [goal, ...others] = pictures.filter((resource) => resource !== robot);
    return zRobotConfig.parse({
      robotId: robot?.id ?? null,
      goalId: goal?.id ?? null,
      wallIds: others.slice(0, 6).map((resource) => resource.id),
      ...startingConfig('robot-grid', catalog, preset),
    });
  },
  // Short, because on a phone the companion says it in a narrow bubble. It does not say who walks: that may also be a tractor or a rocket.
  instructions: ({ mode }) =>
    mode === 'debug'
      ? text('Find the mistake and repair it.', 'Trouve l’erreur et corrige-la.', 'نَبْحَثُ عَنِ الْخَطَأِ وَنُصْلِحُه.')
      : text('Show the way, then press play.', 'Montre le chemin, puis touche le bouton vert.', 'نَدُلُّ عَلَى الطَّرِيقِ، ثُمَّ نَضْغَطُ زِرَّ التَّشْغِيل.'),
  resourceIds: ({ robotId, goalId, itemId, wallIds }) => [...new Set([robotId, goalId, itemId, ...wallIds].filter((id) => id !== null))],

  slots: [
    { id: 'robot', label: text('Who walks', 'Qui marche', 'من يمشي'), help: text('Empty: Zero or One.', 'Sans image : Zéro ou One.', 'فارغ: زيرو أو ون.'), kinds: ['character', 'object', 'animal'], ...single('robotId') },
    { id: 'goal', label: text('The goal', 'Le but', 'الهدف'), help: text('Empty: a flag.', 'Sans image : un drapeau.', 'فارغ: علم.'), kinds: ['object', 'animal', 'character', 'symbol', 'shape', 'number', 'letter'], ...single('goalId') },
    {
      id: 'walls',
      label: text('Obstacles', 'Obstacles', 'العوائق'),
      help: text('Empty: rocks.', 'Sans image : des rochers.', 'فارغ: صخور.'),
      kinds: ['object', 'animal'],
      min: 0,
      max: 6,
      get: (config) => config.wallIds,
      set: (config, wallIds) => ({ ...config, wallIds }),
    },
    { id: 'item', label: text('Things to pick up', 'Objets à ramasser', 'أشياء للالتقاط'), help: text('Empty: stars.', 'Sans image : des étoiles.', 'فارغ: نجوم.'), kinds: ['object', 'symbol', 'shape', 'number', 'letter'], ...single('itemId') },
  ],
  settings: [
    {
      id: 'mode',
      type: 'choice',
      label: text('What children do', 'Ce que font les enfants', 'ما يفعله الأطفال'),
      options: [
        { value: 'program', label: text('Write a program', 'Écrire un programme', 'كتابة برنامج') },
        { value: 'debug', label: text('Repair a program', 'Réparer un programme', 'إصلاح برنامج') },
      ],
      get: (config) => config.mode,
      set: (config, value) => ({ ...config, mode: value as RobotConfig['mode'] }),
    },
    {
      id: 'control',
      type: 'choice',
      level: true,
      label: text('Commands', 'Commandes', 'الأوامر'),
      help: text('Arrows are easier. Turning teaches children to think from the point of view of the robot.', "Les flèches sont plus faciles. Tourner apprend à se mettre à la place du robot.", 'الأسهم أسهل. أما الدوران فيعلّم الطفل التفكير من منظور الروبوت.'),
      options: [
        { value: 'arrows', label: text('Arrows', 'Flèches', 'أسهم') },
        { value: 'turns', label: text('Forward and turn', 'Avancer et tourner', 'التقدم والدوران') },
      ],
      get: (config, level) => config.levels[level].control,
      set: (config, value, level) => setLevel(config, level, { control: value as Control }),
    },
    {
      id: 'repeat',
      type: 'toggle',
      level: true,
      label: text('Repeat block', 'Bloc « répéter »', 'كتلة التكرار'),
      get: (config, level) => config.levels[level].repeat,
      set: (config, repeat, level) => setLevel(config, level, { repeat }),
    },
    levelNumber('rounds', text('Rounds', 'Manches', 'الجولات'), 1, 12, false),
    levelNumber('cols', text('Width of the map', 'Largeur de la carte', 'عرض الخريطة'), 3, 8),
    levelNumber('rows', text('Height of the map', 'Hauteur de la carte', 'ارتفاع الخريطة'), 2, 6),
    levelNumber('walls', text('Number of obstacles', 'Nombre d’obstacles', 'عدد العوائق'), 0, 16),
    levelNumber('items', text('Number of things to pick up', 'Nombre d’objets à ramasser', 'عدد الأشياء للالتقاط'), 0, 3),
  ],

  validate: (config, ctx) =>
    config.maps
      .map((map, index) => ({ map, index }))
      .filter(({ map }) => map.level === ctx.difficulty && solve(map, forLevel(config.levels, map.level).control) === null)
      .map(({ index }) => ({
        level: 'error' as const,
        slotId: 'maps',
        message: text(`On map ${index + 1} the robot cannot reach the goal.`, `Sur la carte ${index + 1}, le robot ne peut pas atteindre le but.`, `في الخريطة ${index + 1} لا يستطيع الروبوت الوصول إلى الهدف.`),
      })),
  plan: (config, ctx) => {
    const { rng, rules, difficulty } = ctx;
    const level = forLevel(config.levels, difficulty);
    const task = (map: RobotMap): Task | null => {
      const solution = level.repeat ? solveWithRepeats(map, level.control) : solve(map, level.control)?.map((type): Block => ({ type }));
      return solution ? { map, solution } : null;
    };
    const drawn = config.maps.filter((map) => map.level === difficulty).flatMap((map) => task(map) ?? []);
    const walls = Math.min(level.walls, Math.floor((level.cols * level.rows) / 2));
    const seen = new Set<string>();
    /** Every round is of a new kind, or, when there are not enough of them, at least another program. */
    const invent = (): Task => {
      for (let tries = 1; ; tries++) {
        const next = task(inventMap(rng, { ...level, walls, repeating: level.repeat }))!;
        const [kind, program] = [kindOf(next.solution), JSON.stringify(next.solution)];
        if (seen.has(tries <= 10 ? kind : program) && tries < 16) continue;
        seen.add(kind).add(program);
        return next;
      }
    };
    const tasks =
      drawn.length > 0
        ? drawn.slice(0, rules.rounds ?? drawn.length)
        : // The easiest comes first.
          Array.from({ length: rules.rounds ?? level.rounds }, invent).sort((a, b) => countBlocks(a.solution) - countBlocks(b.solution));
    const known = (id: string | null) => (id && ctx.resource(id) ? id : null);
    const isLoop = level.repeat && config.mode === 'program';
    return tasks.map(
      ({ map, solution }, index): RobotRound => ({
        map,
        control: level.control,
        commands: [...(level.control === 'arrows' ? ARROW_COMMANDS : TURN_COMMANDS)],
        repeat: level.repeat,
        starter: config.mode === 'debug' ? breakProgram(rng, map, solution) : isLoop && index === 0 ? firstRing(solution) : [],
        solution,
        maxBlocks: roomFor({ map, solution }, isLoop && index >= tasks.length / 2),
        robotId: known(config.robotId),
        goalId: known(config.goalId),
        itemId: known(config.itemId),
        wallIds: config.wallIds.filter((id) => known(id)),
      }),
    );
  },

  suggest: ({ resources, catalog }) => {
    const pictures = resources.filter(isPicture);
    if (pictures.length === 0) return { ideas: [], missing: [] };
    const config = (preset: Partial<RobotConfig>) => robotGrid.createConfig({ resources: pictures, catalog, preset }) as unknown as Record<string, unknown>;
    const reason = text('One picture is the goal, the others are obstacles.', 'Une image sert de but, les autres d’obstacles.', 'صورة واحدة هي الهدف، والصور الأخرى عوائق.');
    return {
      ideas: [
        { id: 'robot-grid:program', templateId: 'robot-first-steps', engineId: 'robot-grid', title: text('Show the way', 'Montre le chemin', 'لِنُرِ الرُّوبُوتَ الطَّرِيق'), reason, config: config({ mode: 'program' }), score: 0.35 },
        { id: 'robot-grid:debug', templateId: 'robot-debug', engineId: 'robot-grid', title: text('Repair the program', 'Répare le programme', 'لِنُصْلِحِ الْبَرْنَامَج'), reason, config: config({ mode: 'debug' }), score: 0.25 },
      ],
      missing: [],
    };
  },
  // Who walks and where to are only decoration; the way is what is learned.
  retheme: (config, objectIds) => (objectIds.length > 0 ? { ...config, goalId: objectIds[0], wallIds: objectIds.slice(1, 5), itemId: objectIds[5] ?? null } : null),
};
