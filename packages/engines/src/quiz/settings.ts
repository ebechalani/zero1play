// What teachers can change. Their own questions are written in `Editor.tsx`, once for each language.
import type { LocalizedText, SettingSpec } from '@zero1/core';
import { setLevel } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import { CLASSES, type WordClass } from './classes.ts';
import type { QuizConfig } from './logic.ts';
import type { Pace, Topic } from './plan.ts';

const TOPIC_NAMES: Record<Topic, LocalizedText> = {
  animals: text('Animals', 'Les animaux', 'الحيوانات'),
  nature: text('Nature', 'La nature', 'الطبيعة'),
  body: text('The body', 'Le corps', 'الجسم'),
  earth: text('Earth and space', 'La Terre et l’espace', 'الأرض والفضاء'),
  life: text('Everyday life', 'La vie de tous les jours', 'الحياة اليومية'),
};
const CLASS_NAMES: Record<WordClass, LocalizedText> = {
  noun: text('Nouns', 'Noms', 'الاسم'),
  verb: text('Verbs', 'Verbes', 'الفعل'),
  adjective: text('Adjectives', 'Adjectifs', 'الصفة'),
  pronoun: text('Pronouns', 'Pronoms', 'الضمير'),
  article: text('Articles (not in Arabic)', 'Articles (pas en arabe)', 'أداة التعريف والتنكير (ليست بالعربية)'),
  adverb: text('Adverbs (not in Arabic)', 'Adverbes (pas en arabe)', 'الظرف (ليس بالعربية)'),
  particle: text('Particles (only in Arabic)', 'Particules (seulement en arabe)', 'الحرف (بالعربية فقط)'),
};
const PACE_NAMES: Record<Pace, LocalizedText> = {
  calm: text('Very slow', 'Très lent', 'بطيء جدًا'),
  slow: text('Slow', 'Lent', 'بطيء'),
  quick: text('Quick', 'Rapide', 'سريع'),
  fast: text('Very quick', 'Très rapide', 'سريع جدًا'),
};
const optionsOf = <Value extends string>(names: Record<Value, LocalizedText>, values = Object.keys(names) as Value[]) => values.map((value) => ({ value, label: names[value] }));

const asks = ({ mode }: QuizConfig) => mode === 'own' || mode === 'world';
const spots = ({ mode }: QuizConfig) => mode === 'spot';

export const settings: SettingSpec<QuizConfig>[] = [
  {
    id: 'mode', type: 'choice',
    label: text('What the game asks', 'Ce que demande le jeu', 'ما تسأل عنه اللعبة'),
    options: [
      { value: 'own', label: text('Your own questions', 'Vos propres questions', 'أسئلتك الخاصة') },
      { value: 'world', label: text('Questions about the world', 'Questions sur le monde', 'أسئلة عن العالم') },
      { value: 'grammar', label: text('Word classes in a sentence', 'Les classes de mots dans une phrase', 'أقسام الكلام في جملة') },
      { value: 'spot', label: text('Words seen at a glance', 'Les mots vus en un clin d’œil', 'كلمات تُقرأ بلمحة') },
    ],
    get: ({ mode }) => mode,
    set: (config, mode) => ({ ...config, mode: mode as QuizConfig['mode'] }),
  },
  {
    id: 'topics', type: 'multi', visible: ({ mode }) => mode === 'world',
    label: text('Topics', 'Thèmes', 'الموضوعات'),
    help: text('Without a choice, all of them take part.', 'Sans choix, tous les thèmes sont proposés.', 'إن لم تختر شيئًا، تشارك جميع الموضوعات.'),
    options: optionsOf(TOPIC_NAMES),
    get: ({ topics }) => topics,
    set: (config, topics) => ({ ...config, topics: topics as Topic[] }),
  },
  {
    id: 'classes', type: 'multi', visible: ({ mode }) => mode === 'grammar',
    label: text('Word classes', 'Classes de mots', 'أقسام الكلام'),
    help: text(
      'Without a choice, the level decides: nouns and verbs first, the others at level 3.',
      'Sans choix, le niveau décide : d’abord les noms et les verbes, les autres au niveau 3.',
      'إن لم تختر شيئًا، يقرر المستوى: الاسم والفعل والحرف أولًا، ثم الصفة والضمير في المستوى 3.',
    ),
    options: optionsOf(CLASS_NAMES, [...CLASSES]),
    get: ({ classes }) => classes,
    set: (config, classes) => ({ ...config, classes: classes as WordClass[] }),
  },
  {
    id: 'aloud', type: 'toggle', visible: asks,
    label: text('Read questions and answers aloud', 'Lire les questions et les réponses à voix haute', 'قراءة الأسئلة والأجوبة بصوت عال'),
    help: text('When this is off, children read by themselves and touch the loudspeaker for help.', 'Sinon, les enfants lisent seuls et touchent le haut-parleur pour se faire aider.', 'عند إيقافه، يقرأ الأطفال وحدهم ويلمسون مكبر الصوت للمساعدة.'),
    get: ({ aloud }) => aloud,
    set: (config, aloud) => ({ ...config, aloud }),
  },
  {
    id: 'direction', type: 'choice', visible: spots,
    label: text('Where the words appear', 'Où les mots apparaissent', 'مكان ظهور الكلمات'),
    options: [
      { value: 'line', label: text('Along lines, as in a text', 'Sur des lignes, comme dans un texte', 'على أسطر كما في نص') },
      { value: 'column', label: text('In a column, from top to bottom', 'En colonne, de haut en bas', 'في عمود من الأعلى إلى الأسفل') },
    ],
    get: ({ direction }) => direction,
    set: (config, direction) => ({ ...config, direction: direction as QuizConfig['direction'] }),
  },
  {
    id: 'answers', type: 'number', level: true, min: 2, max: 6, visible: asks,
    label: text('Answers to choose from', 'Réponses proposées', 'عدد الأجوبة المعروضة'),
    help: text('Our own questions have up to 4.', 'Nos questions en ont 4 au plus.', 'لأسئلتنا الجاهزة 4 أجوبة على الأكثر.'),
    get: ({ levels }, level) => levels[level].answers,
    set: (config, answers, level) => setLevel(config, level, { answers }),
  },
  {
    id: 'count', type: 'number', level: true, min: 3, max: 12, visible: spots,
    label: text('Words in a list', 'Mots par liste', 'عدد الكلمات في القائمة'),
    get: ({ levels }, level) => levels[level].count,
    set: (config, count, level) => setLevel(config, level, { count }),
  },
  {
    id: 'pace', type: 'choice', level: true, visible: spots,
    label: text('Pace of the words', 'Vitesse des mots', 'سرعة الكلمات'),
    options: optionsOf(PACE_NAMES),
    get: ({ levels }, level) => levels[level].pace,
    set: (config, pace, level) => setLevel(config, level, { pace: pace as Pace }),
  },
  {
    id: 'asks', type: 'number', level: true, min: 1, max: 4, visible: spots,
    label: text('Questions after each list', 'Questions après chaque liste', 'عدد الأسئلة بعد كل قائمة'),
    get: ({ levels }, level) => levels[level].asks,
    set: (config, asks, level) => setLevel(config, level, { asks }),
  },
  {
    id: 'rounds', type: 'number', level: true, min: 1, max: 40,
    label: text('Rounds', 'Manches', 'الجولات'),
    get: ({ levels }, level) => levels[level].rounds,
    set: (config, rounds, level) => setLevel(config, level, { rounds }),
  },
];
