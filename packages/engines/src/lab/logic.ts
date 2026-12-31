import { forLevel, type Difficulty, type EngineLogic, type LocalizedText, type SettingSpec } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import { ENERGY_TASKS, planEnergy, type EnergyRound, type EnergyTask } from './energy.ts';
import { LOCK_PLANS, LOCK_TASKS, type LockRound, type LockTask } from './lock.ts';
import { WATER_PLANS, WATER_TASKS, type WaterRound, type WaterTask } from './water.ts';

const zScene = z.enum(['water', 'lock', 'energy']);
export type SceneId = z.output<typeof zScene>;

const zLabConfig = z.object({
  scene: zScene.default('water'),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(12),
      /** The next thing glows. */
      guide: z.boolean(),
      water: z.array(z.enum(WATER_TASKS)).max(WATER_TASKS.length),
      lock: z.array(z.enum(LOCK_TASKS)).max(LOCK_TASKS.length),
      energy: z.array(z.enum(ENERGY_TASKS)).max(ENERGY_TASKS.length),
    },
    {
      1: { rounds: 3, guide: true, water: ['flowers', 'journey', 'frost'], lock: ['up', 'down', 'full'], energy: ['wind', 'sun', 'pair'] },
      2: { rounds: 4, guide: false, water: ['flowers', 'shower', 'frost', 'journey'], lock: ['up', 'empty', 'open', 'stairs'], energy: ['pair', 'mix', 'clouds', 'evening'] },
      3: { rounds: 4, guide: false, water: ['shower', 'thaw', 'both', 'again'], lock: ['open', 'meet', 'stairs-down', 'stairs-meet'], energy: ['mix', 'calm', 'store', 'whole-day'] },
    },
  ),
});
export type LabConfig = z.output<typeof zLabConfig>;
export type LabRound = WaterRound | LockRound | EnergyRound;

const NAME = text('How does it work?', 'Comment ça marche ?', 'كَيْفَ يَعْمَلُ هٰذَا؟');

/** One spoken sentence. Without the glow a child has to find the beginning. */
const TODO: Record<SceneId, Record<'guided' | 'alone', LocalizedText>> = {
  water: {
    guided: text('Let’s send the water on its journey! Touch what glows.', 'Faisons voyager l’eau ! Touche ce qui brille.', 'لِنُرْسِلِ الْمَاءَ فِي رِحْلَتِه! نَلْمِسُ مَا يَلْمَع.'),
    alone: text('Where is the little drop, and where does it have to go?', 'Où est la petite goutte, et où doit-elle aller ?', 'أَيْنَ الْقَطْرَةُ الصَّغِيرَة، وَإِلَى أَيْنَ تَذْهَب؟'),
  },
  lock: {
    guided: text('Let’s help the boat over the hill! Touch what glows.', 'Aidons le bateau à passer la colline ! Touche ce qui brille.', 'لِنُسَاعِدِ الْقَارِبَ عَلَى عُبُورِ التَّلَّة! نَلْمِسُ مَا يَلْمَع.'),
    alone: text('How do the boats get through the lock?', 'Comment les bateaux passent-ils l’écluse ?', 'كَيْفَ تَعْبُرُ الْقَوَارِبُ الْهَوِيس؟'),
  },
  energy: {
    guided: text('Let’s make light for the town! Touch what glows.', 'Faisons de la lumière pour la ville ! Touche ce qui brille.', 'لِنُنِرِ الْمَدِينَة! نَلْمِسُ مَا يَلْمَع.'),
    alone: text('Light for every house: as many suns made as used!', 'De la lumière partout : autant de soleils produits qu’utilisés !', 'النُّورُ لِكُلِّ بَيْت: نُنْتِجُ شُمُوسًا بِعَدَدِ مَا نَسْتَهْلِك!'),
  },
};

const option = (value: string, en: string, fr: string, ar: string) => ({ value, label: text(en, fr, ar) });

/** What a scene can ask for. The words are for teachers. */
const tasksOf = <Task extends string>(scene: SceneId, options: { value: string; label: LocalizedText }[]): SettingSpec<LabConfig> => ({
  id: `${scene}-tasks`,
  type: 'multi',
  level: true,
  visible: (config) => config.scene === scene,
  label: text('Tasks', 'Tâches', 'المهام'),
  help: text('They come in this order, from easy to hard.', 'Elles viennent dans cet ordre, de la plus facile à la plus difficile.', 'تأتي بهذا الترتيب، من الأسهل إلى الأصعب.'),
  options,
  get: (config, level) => config.levels[level][scene],
  set: (config, value, level) => setLevel(config, level, { [scene]: options.map((one) => one.value).filter((id) => value.includes(id)) as Task[] }),
});

/** Whoever ticks nothing gets the usual tasks. */
function tasksFor(config: LabConfig, difficulty: Difficulty): string[] {
  const chosen = forLevel(config.levels, difficulty)[config.scene];
  return chosen.length > 0 ? chosen : forLevel(zLabConfig.parse({}).levels, difficulty)[config.scene];
}

export const lab: EngineLogic<LabConfig, LabRound> = {
  id: 'lab',
  version: '1.0.0',
  name: NAME,
  description: text(
    'Children set a small world going and see how it works: the water cycle, a canal lock, electricity for a town.',
    'Les enfants mettent en marche un petit monde et voient comment il fonctionne : le cycle de l’eau, une écluse, l’électricité d’une ville.',
    'يشغّل الأطفال عالمًا صغيرًا ويرون كيف يعمل: دورة الماء، هويس القناة، كهرباء المدينة.',
  ),
  schema: zLabConfig,

  createConfig: ({ catalog, preset }) => zLabConfig.parse(startingConfig('lab', catalog, preset)),
  instructions: ({ scene, levels }, difficulty) => TODO[scene][forLevel(levels, difficulty).guide ? 'guided' : 'alone'],
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'scene', type: 'choice',
      label: text('World', 'Monde', 'العالم'),
      options: [
        option('water', 'The journey of water', 'Le voyage de l’eau', 'رحلة الماء'),
        option('lock', 'The canal lock', 'L’écluse', 'هويس القناة'),
        option('energy', 'Power for the town', 'L’électricité de la ville', 'كهرباء المدينة'),
      ],
      get: (config) => config.scene,
      set: (config, scene) => ({ ...config, scene: zScene.parse(scene) }),
    },
    {
      id: 'guide', type: 'toggle', level: true,
      label: text('Show the next step', 'Montrer l’étape suivante', 'إظهار الخطوة التالية'),
      help: text('What can be touched next glows.', 'Ce qu’il faut toucher ensuite brille.', 'يلمع ما يجب لمسه بعد ذلك.'),
      get: (config, level) => config.levels[level].guide,
      set: (config, guide, level) => setLevel(config, level, { guide }),
    },
    tasksOf<WaterTask>('water', [
      option('flowers', 'Rain for the flowers', 'De la pluie pour les fleurs', 'مطر للأزهار'),
      option('journey', 'The whole cycle', 'Le cycle entier', 'الدورة كاملة'),
      option('frost', 'The whole cycle with snow', 'Le cycle entier avec de la neige', 'الدورة كاملة مع الثلج'),
      option('shower', 'Water for the shower', 'De l’eau pour la douche', 'ماء للاستحمام'),
      option('both', 'Water for the flowers and for the shower', 'De l’eau pour les fleurs et pour la douche', 'ماء للأزهار وللاستحمام'),
      option('thaw', 'Melt the snow, then water for everybody', 'Faire fondre la neige, puis de l’eau pour tous', 'إذابة الثلج ثم ماء للجميع'),
      option('again', 'Used water becomes clean water again', 'L’eau usée redevient propre', 'الماء المستعمل يعود نظيفًا'),
    ]),
    tasksOf<LockTask>('lock', [
      option('up', 'A boat goes up', 'Un bateau monte', 'قارب يصعد'),
      option('down', 'A boat goes down', 'Un bateau descend', 'قارب ينزل'),
      option('full', 'Up, and the chamber has to be emptied first', 'Monter, après avoir vidé le sas', 'الصعود بعد تفريغ الحجرة'),
      option('empty', 'Down, and the chamber has to be filled first', 'Descendre, après avoir rempli le sas', 'النزول بعد ملء الحجرة'),
      option('open', 'The wrong gate is open', 'La mauvaise porte est ouverte', 'البوابة الخطأ مفتوحة'),
      option('stairs', 'Up through two chambers', 'Monter par deux sas', 'الصعود عبر حجرتين'),
      option('meet', 'Two boats, one up and one down', 'Deux bateaux, l’un monte, l’autre descend', 'قاربان، أحدهما يصعد والآخر ينزل'),
      option('stairs-down', 'Down through two chambers', 'Descendre par deux sas', 'النزول عبر حجرتين'),
      option('stairs-meet', 'Two boats and two chambers', 'Deux bateaux et deux sas', 'قاربان وحجرتان'),
    ]),
    tasksOf<EnergyTask>('energy', [
      option('wind', 'Electricity from the wind', 'L’électricité du vent', 'كهرباء من الرياح'),
      option('sun', 'Electricity from the sun', 'L’électricité du soleil', 'كهرباء من الشمس'),
      option('pair', 'Sun and wind together', 'Le soleil et le vent ensemble', 'الشمس والرياح معًا'),
      option('mix', 'Choose from sun, wind and water', 'Choisir entre soleil, vent et eau', 'الاختيار بين الشمس والرياح والماء'),
      option('clouds', 'Clouds cover the sun', 'Des nuages cachent le soleil', 'الغيوم تحجب الشمس'),
      option('evening', 'From day to evening', 'Du jour au soir', 'من النهار إلى المساء'),
      option('calm', 'The wind has stopped', 'Le vent est tombé', 'توقفت الرياح'),
      option('store', 'Store electricity for the evening', 'Garder de l’électricité pour le soir', 'تخزين الكهرباء للمساء'),
      option('whole-day', 'Day, evening and night', 'Le jour, le soir et la nuit', 'النهار والمساء والليل'),
    ]),
  ],

  validate: () => [],
  plan: (config, { difficulty, rules, rng }) => {
    const { rounds, guide } = forLevel(config.levels, difficulty);
    const tasks = tasksFor(config, difficulty);
    const begin = rng.int(0, 5);
    return Array.from({ length: rules.rounds ?? rounds }, (_, i): LabRound => {
      const task = tasks[i % tasks.length];
      // A task that comes back begins in another way.
      const pick = <Plan>(plans: Plan[]) => plans[(begin + Math.floor(i / tasks.length)) % plans.length];
      if (config.scene === 'water') return { scene: 'water', task: task as WaterTask, guide, ...pick(WATER_PLANS[task as WaterTask]) };
      if (config.scene === 'lock') return { scene: 'lock', task: task as LockTask, guide, ...pick(LOCK_PLANS[task as LockTask]) };
      return planEnergy(task as EnergyTask, guide, rng);
    });
  },
  suggest: () => ({ ideas: [], missing: [] }),
  printable: ({ scene }) => scene !== 'energy',
};
