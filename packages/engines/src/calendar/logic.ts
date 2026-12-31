import { forLevel, type Difficulty, type EngineLogic, type LocalizedText, type SettingSpec } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import { readFeast, readFeasts } from './feasts.ts';
import { COUNT_TASKS, FIND_TASKS, planCount, planFind, planYear, YEAR_TASKS, type CalendarRound } from './rounds.ts';

export const MODES = ['find', 'count', 'year'] as const;
export type Mode = (typeof MODES)[number];
const FEASTS = 12;
const FEAST_LETTERS = 40;

const zCalendarConfig = z.object({
  mode: z.enum(MODES).default('find'),
  firstDay: z.enum(['monday', 'sunday']).default('monday'),
  /** Arabic has two sets of names for the months. */
  monthNames: z.enum(['levant', 'other']).default('levant'),
  feasts: z.array(z.string().max(FEAST_LETTERS)).max(FEASTS).default([]),
  levels: zLevels(
    {
      find: z.array(z.enum(FIND_TASKS)).min(1).max(FIND_TASKS.length),
      count: z.array(z.enum(COUNT_TASKS)).min(1).max(COUNT_TASKS.length),
      year: z.array(z.enum(YEAR_TASKS)).min(1).max(YEAR_TASKS.length),
      turns: z.number().int().min(1).max(5),
      most: z.number().int().min(2).max(27),
      across: z.boolean(),
      gaps: z.number().int().min(1).max(11),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { find: ['day', 'some'], count: ['when', 'until'], year: ['week'], turns: 1, most: 7, across: false, gaps: 5, rounds: 5 },
      2: { find: ['some', 'nth', 'date'], count: ['when', 'until', 'ago'], year: ['seasons', 'months'], turns: 2, most: 14, across: false, gaps: 7, rounds: 6 },
      3: { find: ['nth', 'date', 'weekday', 'far'], count: ['when', 'until', 'ago'], year: ['month-steps', 'day-steps'], turns: 5, most: 18, across: true, gaps: 11, rounds: 6 },
    },
  ),
});
export type CalendarConfig = z.output<typeof zCalendarConfig>;
type Level = CalendarConfig['levels'][1];
type Setting = SettingSpec<CalendarConfig>;

const INSTRUCTIONS = {
  find: text('Let’s look at the calendar!', 'Cherche sur le calendrier !', 'لِنَبْحَثْ فِي التَّقْوِيم!'),
  count: text('Let’s count the days!', 'Compte les jours !', 'لِنَعُدَّ الْأَيَّام!'),
  week: text('Let’s put the days in order!', 'Mets les jours dans l’ordre !', 'لِنُرَتِّبْ أَيَّامَ الْأُسْبُوع!'),
  year: text('Let’s put the year in order!', 'Remets l’année dans l’ordre !', 'لِنُرَتِّبِ السَّنَة!'),
  steps: text('Let’s count around the ring!', 'Compte en faisant le tour !', 'لِنَعُدَّ حَوْلَ الدَّائِرَة!'),
} satisfies Record<string, LocalizedText>;

function instructionOf({ mode, levels }: CalendarConfig, difficulty: Difficulty, round?: CalendarRound): LocalizedText {
  if (mode !== 'year') return INSTRUCTIONS[mode];
  if (round?.mode === 'steps') return INSTRUCTIONS.steps;
  if (round?.mode === 'order') return round.ring === 'week' ? INSTRUCTIONS.week : INSTRUCTIONS.year;
  const { year } = forLevel(levels, difficulty);
  if (year.every((task) => task === 'week')) return INSTRUCTIONS.week;
  return year.every((task) => task === 'month-steps' || task === 'day-steps') ? INSTRUCTIONS.steps : INSTRUCTIONS.year;
}

/* ---------- Settings ---------- */

type TaskList = 'find' | 'count' | 'year';
/** Which questions come up. At least one always stays. */
const tasks = <Mode extends TaskList>(mode: Mode, all: readonly Level[Mode][number][], names: Record<Level[Mode][number], LocalizedText>): Setting => ({
  id: `${mode}-tasks`, type: 'multi', level: true, visible: (config) => config.mode === mode,
  label: text('Questions', 'Questions', 'الأسئلة'),
  options: all.map((value) => ({ value, label: names[value as Level[Mode][number]] })),
  get: ({ levels }, level) => levels[level][mode],
  set: (config, value, level) => {
    const chosen = all.filter((task) => value.includes(task));
    return setLevel(config, level, { [mode]: chosen.length > 0 ? chosen : [all[0]] });
  },
});

const amount = (key: 'turns' | 'most' | 'gaps' | 'rounds', [min, max]: [number, number], label: LocalizedText, visible?: Setting['visible']): Setting => ({
  id: key, type: 'number', level: true, min, max, label, visible,
  get: ({ levels }, level) => levels[level][key],
  set: (config, value, level) => setLevel(config, level, { [key]: value }),
});

const asks = (...wanted: string[]) => ({ mode, levels }: CalendarConfig) => ([1, 2, 3] as const).some((level) => levels[level][mode].some((task) => wanted.includes(task)));

const settings: Setting[] = [
  {
    id: 'mode', type: 'choice',
    label: text('Game', 'Jeu', 'اللعبة'),
    options: [
      { value: 'find', label: text('Find a day', 'Trouver un jour', 'إيجاد يوم') },
      { value: 'count', label: text('Count the days', 'Compter les jours', 'عدّ الأيام') },
      { value: 'year', label: text('The round year', 'La ronde de l’année', 'دائرة السنة') },
    ],
    get: ({ mode }) => mode,
    set: (config, mode) => ({ ...config, mode: mode as Mode }),
  },
  tasks('find', FIND_TASKS, {
    day: text('Find the 14th', 'Trouver le 14', 'إيجاد اليوم الرابع عشر'),
    some: text('Find a Tuesday', 'Trouver un mardi', 'إيجاد يوم ثلاثاء'),
    nth: text('Find the second Tuesday', 'Trouver le deuxième mardi', 'إيجاد يوم الثلاثاء الثاني'),
    date: text('Turn the pages and find 8 March', 'Tourner les pages et trouver le 8 mars', 'تقليب الصفحات وإيجاد 8 آذار'),
    weekday: text('Which day of the week is the 23rd?', 'Quel jour de la semaine est le 23 ?', 'أي يوم من الأسبوع هو الثالث والعشرون؟'),
    far: text('Turn the pages: which day of the week is 8 March?', 'Tourner les pages : quel jour est le 8 mars ?', 'تقليب الصفحات: أي يوم من الأسبوع هو 8 آذار؟'),
  }),
  tasks('count', COUNT_TASKS, {
    when: text('The party is in 9 days: when?', 'La fête est dans 9 jours : quand ?', 'الحفلة بعد 9 أيام: متى؟'),
    until: text('How many days until the party?', 'Combien de jours avant la fête ?', 'كم يومًا بقي حتى الحفلة؟'),
    ago: text('The party was 9 days ago: when?', 'La fête était il y a 9 jours : quand ?', 'كانت الحفلة قبل 9 أيام: متى؟'),
  }),
  tasks('year', YEAR_TASKS, {
    week: text('Put the days of the week in order', 'Ranger les jours de la semaine', 'ترتيب أيام الأسبوع'),
    seasons: text('Put the seasons in order', 'Ranger les saisons', 'ترتيب الفصول'),
    months: text('Put the months in order', 'Ranger les mois', 'ترتيب الأشهر'),
    'month-steps': text('Which month is three months after May?', 'Quel mois vient trois mois après mai ?', 'أي شهر يأتي بعد أيار بثلاثة أشهر؟'),
    'day-steps': text('Which day is ten days after Tuesday?', 'Quel jour vient dix jours après mardi ?', 'أي يوم يأتي بعد الثلاثاء بعشرة أيام؟'),
  }),
  amount('turns', [1, 5], text('Pages to turn at most', 'Pages à tourner au plus', 'أكبر عدد من الصفحات للتقليب'), (config) => config.mode === 'find' && asks('date', 'far')(config)),
  amount('most', [2, 27], text('Most steps to count', 'Nombre maximal de pas à compter', 'أكبر عدد من الخطوات للعدّ'), (config) => config.mode === 'count' || asks('month-steps', 'day-steps')(config)),
  {
    id: 'across', type: 'toggle', level: true, visible: ({ mode }) => mode === 'count',
    label: text('Count across the end of a month', 'Compter en passant au mois suivant', 'العد مع الانتقال إلى الشهر التالي'),
    help: text('The page has to be turned on the way.', 'Il faut tourner la page en chemin.', 'يجب تقليب الصفحة أثناء العدّ.'),
    get: ({ levels }, level) => levels[level].across,
    set: (config, across, level) => setLevel(config, level, { across }),
  },
  amount('gaps', [1, 11], text('Empty places at most', 'Places vides au plus', 'أكبر عدد من الأماكن الفارغة'), (config) => config.mode === 'year' && asks('week', 'seasons', 'months')(config)),
  {
    id: 'firstDay', type: 'choice',
    label: text('First day of the week', 'Premier jour de la semaine', 'أول أيام الأسبوع'),
    options: [
      { value: 'monday', label: text('Monday', 'Lundi', 'الاثنين') },
      { value: 'sunday', label: text('Sunday', 'Dimanche', 'الأحد') },
    ],
    get: ({ firstDay }) => firstDay,
    set: (config, firstDay) => ({ ...config, firstDay: firstDay as CalendarConfig['firstDay'] }),
  },
  {
    id: 'monthNames', type: 'choice', advanced: true,
    label: text('Arabic names of the months', 'Noms arabes des mois', 'أسماء الأشهر بالعربية'),
    options: [
      { value: 'levant', label: text('كانون الثاني, شباط, آذار', 'كانون الثاني, شباط, آذار', 'كانون الثاني، شباط، آذار') },
      { value: 'other', label: text('يناير, فبراير, مارس', 'يناير, فبراير, مارس', 'يناير، فبراير، مارس') },
    ],
    get: ({ monthNames }) => monthNames,
    set: (config, monthNames) => ({ ...config, monthNames: monthNames as CalendarConfig['monthNames'] }),
  },
  {
    id: 'feasts', type: 'lines', lines: FEASTS, letters: FEAST_LETTERS, visible: ({ mode }) => mode !== 'year',
    label: text('Your own special days', 'Vos propres jours de fête', 'أيامك المميزة'),
    help: text(
      'One in each line: day, month and name. A star marks them on the calendar, and children count the days to them.',
      'Un par ligne : jour, mois et nom. Une étoile les marque sur le calendrier, et les enfants comptent les jours qui les en séparent.',
      'واحد في كل سطر: اليوم والشهر والاسم. تظهر نجمة عندها في التقويم، ويعدّ الأطفال الأيام حتى موعدها.',
    ),
    example: text('21/3 the class party', '21/3 la fête de la classe', '21/3 حفلة الصف'),
    get: ({ feasts }) => feasts,
    set: (config, feasts) => ({ ...config, feasts }),
  },
  amount('rounds', [1, 20], text('Rounds', 'Manches', 'الجولات')),
];

export const calendar: EngineLogic<CalendarConfig, CalendarRound> = {
  id: 'calendar',
  version: '1.0.0',
  name: text('The calendar', 'Le calendrier', 'التَّقْوِيم'),
  description: text(
    'Children find days on a page of a real calendar, count the days to a party, and put days, months and seasons in order.',
    'Les enfants trouvent des jours sur la page d’un vrai calendrier, comptent les jours avant une fête et rangent les jours, les mois et les saisons.',
    'يجد الأطفال أيامًا في صفحة تقويم حقيقي، ويعدّون الأيام حتى موعد حفلة، ويرتبون الأيام والأشهر والفصول.',
  ),
  schema: zCalendarConfig,

  createConfig: ({ catalog, preset }) => zCalendarConfig.parse(startingConfig('calendar', catalog, preset)),
  instructions: instructionOf,
  resourceIds: () => [],
  slots: [],
  settings,

  validate: ({ feasts, mode }) =>
    (mode === 'year' ? [] : feasts).filter((line) => line.trim() && !readFeast(line)).map((line) => ({
      level: 'warning',
      message: text(
        `“${line}” is left out. Write it like this: 21/3 the class party.`,
        `« ${line} » n’est pas pris en compte. Écrivez-le ainsi : 21/3 la fête de la classe.`,
        `لن يظهر "${line}". اكتبه هكذا: 21/3 حفلة الصف.`,
      ),
    })),
  plan: ({ mode, firstDay, feasts, levels }, { difficulty, rules, rng }) => {
    const level = forLevel(levels, difficulty);
    const wish = { ...level, firstDay, feasts: readFeasts(feasts), count: rules.rounds ?? level.rounds };
    if (mode === 'find') return planFind(rng, level.find, wish);
    return mode === 'count' ? planCount(rng, level.count, wish) : planYear(rng, level.year, wish);
  },
  suggest: () => ({ ideas: [], missing: [] }),
};
