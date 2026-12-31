import { forLevel, type EngineLogic, type LocalizedText } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import { LOOKS, planClock, STEPS, type ClockRound, type Step } from './rounds.ts';

export const MODES = ['read', 'set', 'later'] as const;
export type Mode = (typeof MODES)[number];
/** Which numbers are written on the dial. */
const NUMBERS = ['all', 'quarters', 'none'] as const;

const zClockConfig = z.object({
  mode: z.enum(MODES).default('read'),
  levels: zLevels(
    {
      step: z.union([z.literal(30), z.literal(15), z.literal(5), z.literal(1)]),
      look: z.enum(LOOKS),
      answer: z.enum(['choose', 'set']),
      day: z.boolean(),
      across: z.boolean(),
      numbers: z.enum(NUMBERS),
      ring: z.boolean(),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { step: 30, look: 'digits', answer: 'choose', day: false, across: false, numbers: 'all', ring: true, rounds: 5 },
      2: { step: 5, look: 'mixed', answer: 'choose', day: false, across: false, numbers: 'all', ring: false, rounds: 6 },
      3: { step: 1, look: 'mixed', answer: 'set', day: true, across: true, numbers: 'all', ring: false, rounds: 6 },
    },
  ),
});
export type ClockConfig = z.output<typeof zClockConfig>;
export type ClockLevel = ClockConfig['levels'][1];

const INSTRUCTIONS = {
  read: text('What time is it?', 'Quelle heure est-il ?', 'كَمِ السَّاعَة؟'),
  digits: text('What time is it? Let’s set the digits!', 'Quelle heure est-il ? Règle les chiffres !', 'كَمِ السَّاعَة؟ لِنَضْبِطِ الْأَرْقَام!'),
  set: text('Turn the hands of the clock!', 'Tourne les aiguilles de l’horloge !', 'لِنُدِرْ عَقَارِبَ السَّاعَة!'),
  later: text('What time will it be?', 'Quelle heure sera-t-il ?', 'كَمْ سَتَكُونُ السَّاعَة؟'),
} satisfies Record<string, LocalizedText>;

const isNot = (mode: Mode) => (config: ClockConfig) => config.mode !== mode;

export const clock: EngineLogic<ClockConfig, ClockRound> = {
  id: 'clock',
  version: '1.0.0',
  name: text('What time is it?', 'Quelle heure est-il ?', 'كَمِ السَّاعَة؟'),
  description: text(
    'Children read a clock with hands, turn the hands to a given time, and find out what time it will be later.',
    'Les enfants lisent une horloge à aiguilles, tournent les aiguilles pour indiquer une heure et calculent l’heure qu’il sera plus tard.',
    'يقرأ الأطفال ساعة ذات عقارب، ويديرون العقارب إلى وقت معيّن، ويعرفون كم ستكون الساعة لاحقًا.',
  ),
  schema: zClockConfig,

  createConfig: ({ catalog, preset }) => zClockConfig.parse(startingConfig('clock', catalog, preset)),
  instructions: ({ mode, levels }, difficulty) => (mode === 'read' && forLevel(levels, difficulty).answer === 'set' ? INSTRUCTIONS.digits : INSTRUCTIONS[mode]),
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('Game', 'Jeu', 'اللعبة'),
      options: [
        { value: 'read', label: text('Read the clock', 'Lire l’heure', 'قراءة الساعة') },
        { value: 'set', label: text('Turn the hands', 'Tourner les aiguilles', 'إدارة العقارب') },
        { value: 'later', label: text('What time will it be later?', 'Quelle heure sera-t-il plus tard ?', 'كم ستكون الساعة لاحقًا؟') },
      ],
      get: ({ mode }) => mode,
      set: (config, mode) => ({ ...config, mode: mode as Mode }),
    },
    {
      id: 'step', type: 'choice', level: true,
      label: text('Times', 'Heures proposées', 'الأوقات'),
      options: [
        { value: '30', label: text('Full and half hours', 'Heures pile et demi-heures', 'ساعات كاملة وأنصاف ساعات') },
        { value: '15', label: text('Quarters of an hour', 'Quarts d’heure', 'أرباع الساعة') },
        { value: '5', label: text('In steps of five minutes', 'De cinq en cinq minutes', 'كل خمس دقائق') },
        { value: '1', label: text('Every minute', 'À la minute près', 'كل دقيقة') },
      ],
      get: ({ levels }, level) => String(levels[level].step),
      set: (config, step, level) => setLevel(config, level, { step: STEPS.find((one) => String(one) === step) as Step }),
    },
    {
      id: 'answer', type: 'choice', level: true, visible: isNot('set'),
      label: text('How children answer', 'Façon de répondre', 'طريقة الإجابة'),
      options: [
        { value: 'choose', label: text('Choose one of three times', 'Choisir parmi trois heures', 'اختيار وقت من ثلاثة') },
        { value: 'set', label: text('Set the digits themselves', 'Régler les chiffres', 'ضبط الأرقام') },
      ],
      get: ({ levels }, level) => levels[level].answer,
      set: (config, answer, level) => setLevel(config, level, { answer: answer as ClockLevel['answer'] }),
    },
    {
      id: 'look', type: 'choice', level: true,
      label: text('How a time is written', 'Écriture de l’heure', 'كتابة الوقت'),
      help: text('Has no effect where children set the digits themselves.', 'Sans effet quand les enfants règlent eux-mêmes les chiffres.', 'لا أثر له حين يضبط الأطفال الأرقام بأنفسهم.'),
      options: [
        { value: 'digits', label: text('Digits: 3:30', 'Chiffres : 3:30', 'أرقام: 3:30') },
        { value: 'words', label: text('Words: half past three', 'Mots : trois heures et demie', 'كلمات: الثالثة والنصف') },
        { value: 'mixed', label: text('Sometimes digits, sometimes words', 'Tantôt en chiffres, tantôt en mots', 'أرقام أحيانًا وكلمات أحيانًا') },
      ],
      get: ({ levels }, level) => levels[level].look,
      set: (config, look, level) => setLevel(config, level, { look: look as ClockLevel['look'] }),
    },
    {
      id: 'day', type: 'toggle', level: true,
      label: text('24 hours, such as 15:40', 'Sur 24 heures, par exemple 15:40', 'نظام 24 ساعة، مثل 15:40'),
      help: text('A small picture of the sky shows whether it is morning, afternoon or night.', 'Une petite image du ciel montre si c’est le matin, l’après-midi ou la nuit.', 'تبيّن صورة صغيرة للسماء إن كان الوقت صباحًا أو بعد الظهر أو ليلًا.'),
      get: ({ levels }, level) => levels[level].day,
      set: (config, day, level) => setLevel(config, level, { day }),
    },
    {
      id: 'across', type: 'toggle', level: true, visible: (config) => config.mode === 'later',
      label: text('Pass the full hour', 'Passer l’heure pile', 'تجاوز الساعة الكاملة'),
      help: text('For example from 3:50 to 4:15.', 'Par exemple de 3:50 à 4:15.', 'مثلًا من 3:50 إلى 4:15.'),
      get: ({ levels }, level) => levels[level].across,
      set: (config, across, level) => setLevel(config, level, { across }),
    },
    {
      id: 'numbers', type: 'choice', level: true,
      label: text('Numbers on the clock', 'Nombres sur l’horloge', 'الأعداد على الساعة'),
      options: [
        { value: 'all', label: text('1 to 12', 'De 1 à 12', 'من 1 إلى 12') },
        { value: 'quarters', label: text('Only 12, 3, 6 and 9', 'Seulement 12, 3, 6 et 9', '12 و3 و6 و9 فقط') },
        { value: 'none', label: text('None', 'Aucun', 'بلا أعداد') },
      ],
      get: ({ levels }, level) => levels[level].numbers,
      set: (config, numbers, level) => setLevel(config, level, { numbers: numbers as ClockLevel['numbers'] }),
    },
    {
      id: 'ring', type: 'toggle', level: true,
      label: text('Minutes around the clock', 'Minutes autour de l’horloge', 'الدقائق حول الساعة'),
      help: text('5, 10, 15 … on the outer ring. They also appear with the first hint.', '5, 10, 15… sur l’anneau extérieur. Elles apparaissent aussi avec la première aide.', '5 و10 و15 … على الحلقة الخارجية. وتظهر أيضًا مع المساعدة الأولى.'),
      get: ({ levels }, level) => levels[level].ring,
      set: (config, ring, level) => setLevel(config, level, { ring }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 20,
      label: text('Rounds', 'Manches', 'الجولات'),
      get: ({ levels }, level) => levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: () => [],
  plan: ({ mode, levels }, { difficulty, rules, rng }) => {
    const { step, look, answer, day, across, rounds } = forLevel(levels, difficulty);
    return planClock(rng, { mode, step, look, day, across, isChoosing: answer === 'choose', count: rules.rounds ?? rounds });
  },
  suggest: () => ({ ideas: [], missing: [] }),
};
