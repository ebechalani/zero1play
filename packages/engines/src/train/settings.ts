// What teachers can change.
import type { EngineLogic } from '@zero1/core';
import { setLevel } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import type { Task, TrainConfig } from './logic.ts';

export const settings: EngineLogic<TrainConfig>['settings'] = [
  {
    id: 'wagons', type: 'choice',
    label: text('Wagons', 'Wagons', 'العربات'),
    options: [
      { value: 'loads', label: text('Different kinds, such as a tank wagon or a circus tent', 'De différentes sortes : citerne, chapiteau…', 'أنواع مختلفة: صهريج أو خيمة سيرك وغيرها') },
      { value: 'pictures', label: text('Open wagons with your pictures', 'Wagons ouverts avec vos images', 'عربات مفتوحة تحمل صورك') },
    ],
    get: ({ wagons }) => wagons,
    set: (config, wagons) => ({ ...config, wagons: wagons as TrainConfig['wagons'] }),
  },
  {
    id: 'tasks', type: 'multi', level: true,
    label: text('Tasks', 'Consignes', 'المهام'),
    help: text('Several tasks take turns.', 'Plusieurs consignes alternent.', 'تتناوب المهام إذا اخترت أكثر من واحدة.'),
    options: [
      { value: 'same', label: text('Build the same train', 'Reconstruire le même train', 'إعادة تركيب القطار نفسه') },
      { value: 'backwards', label: text('Build it backwards, the last wagon first', 'Le reconstruire à l’envers, le dernier wagon en premier', 'تركيبه بالعكس، العربة الأخيرة أولًا') },
      { value: 'neighbours', label: text('Which wagon was behind, which in front?', 'Quel wagon était derrière, lequel devant ?', 'أي عربة كانت في الخلف وأيها في الأمام؟') },
    ],
    get: (config, level) => config.levels[level].tasks,
    set: (config, tasks, level) => (tasks.length > 0 ? setLevel(config, level, { tasks: tasks as Task[] }) : config),
  },
  {
    id: 'first', type: 'number', level: true, min: 2, max: 7,
    label: text('Wagons in the first round', 'Wagons à la première manche', 'عدد العربات في الجولة الأولى'),
    get: (config, level) => config.levels[level].first,
    set: (config, first, level) => setLevel(config, level, { first }),
  },
  {
    id: 'last', type: 'number', level: true, min: 2, max: 7,
    label: text('Wagons in the last round', 'Wagons à la dernière manche', 'عدد العربات في الجولة الأخيرة'),
    get: (config, level) => config.levels[level].last,
    set: (config, last, level) => setLevel(config, level, { last }),
  },
  {
    id: 'shed', type: 'number', level: true, min: 3, max: 10,
    label: text('Wagons to choose from', 'Wagons au choix', 'عدد العربات المعروضة للاختيار'),
    help: text('There is always at least one more than in the train.', 'Il y en a toujours au moins un de plus que dans le train.', 'يوجد دائمًا عربة واحدة على الأقل أكثر مما في القطار.'),
    get: (config, level) => config.levels[level].shed,
    set: (config, shed, level) => setLevel(config, level, { shed }),
  },
  {
    id: 'similar', type: 'toggle', level: true,
    label: text('Similar wagons in the shed', 'Wagons semblables au choix', 'عربات متشابهة للاختيار'),
    help: text('For example two tank wagons, or two farm animals. That is harder.', 'Par exemple deux citernes, ou deux animaux de la ferme. C’est plus difficile.', 'مثل صهريجين أو حيوانين من المزرعة. هذا أصعب.'),
    get: (config, level) => config.levels[level].similar,
    set: (config, similar, level) => setLevel(config, level, { similar }),
  },
  {
    id: 'rounds', type: 'number', level: true, min: 1, max: 20,
    label: text('Rounds', 'Manches', 'الجولات'),
    get: (config, level) => config.levels[level].rounds,
    set: (config, rounds, level) => setLevel(config, level, { rounds }),
  },
];
